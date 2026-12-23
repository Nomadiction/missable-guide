import type { IndexedRecord, RecordGroups, TextIndex } from './indexRecords';
import { ACTION_WORDS } from './constants/searchWords';
import { isQueryTooShort } from './isQueryTooShort';
import { matchMisspelled, matchVocabulary, type WordWeights } from './matchVocabulary';
import { readQueryWords } from './readQueryWords';

interface QueryWord {
  weights: WordWeights;
  // A word few records hold says more about what is asked: "парашют" outweighs "купить".
  rarity: number;
  // Whether a record with this word alone answers the query. An action does so only when nothing else is asked.
  answersAlone: boolean;
}

interface RecordMatch {
  matchedWords: number;
  weight: number;
  isAnswer: boolean;
}

type RecordOf<Group> = Group extends IndexedRecord<infer T>[] ? T : never;

export interface SearchMatches<Groups extends RecordGroups> {
  // False when a typed word had to be guessed or left out.
  isExact: boolean;
  results: { [Name in keyof Groups]: RecordOf<Groups[Name]>[] };
}

const NO_MATCH: RecordMatch = { matchedWords: 0, weight: 0, isAnswer: false };

// Finds the records of every group that answer the query. All groups are weighed together, so they agree on what counts
// as found: records that hold the most words, and with fewer than `enough` of them, those that hold a word less. A
// record that holds only the action of the query is never found, unless the query is that action alone.
export function findInIndex<Groups extends RecordGroups>(
  query: string,
  { groups, stemByWord }: TextIndex<Groups>,
  enough: number,
): SearchMatches<Groups> {
  const records = Object.values(groups).flat();
  const typedWords = isQueryTooShort(query) ? [] : readQueryWords(query);
  const found = typedWords.map((word) => matchVocabulary(word, stemByWord));
  const asksOnlyAction = typedWords.every((word) => ACTION_WORDS.has(word));
  const queryWords = found.map((known, position) => {
    const word = typedWords[position] ?? '';
    const weights = known.size > 0 ? known : matchMisspelled(word, stemByWord);
    return {
      weights,
      rarity: measureRarity(records, weights),
      answersAlone: asksOnlyAction || !ACTION_WORDS.has(word),
    };
  });
  const matchedCounts = records.map(({ words }) => matchRecord(words, queryWords).matchedWords);
  const mostMatched = matchedCounts.reduce((most, matched) => Math.max(most, matched), 0);
  const leastMatched = findLeastMatched(matchedCounts, mostMatched, enough);
  const results = Object.entries(groups).map(([name, group]) => [name, pickBest(group, queryWords, leastMatched)]);
  return {
    isExact: mostMatched === typedWords.length && found.every((known) => known.size > 0),
    // Object.fromEntries forgets which records each name holds, and the names here are those of the groups.
    results: Object.fromEntries(results) as SearchMatches<Groups>['results'],
  };
}

function findLeastMatched(matchedCounts: number[], mostMatched: number, enough: number): number {
  let least = mostMatched;
  while (least > 1 && matchedCounts.filter((matched) => matched >= least).length < enough) {
    least -= 1;
  }
  return least;
}

// The closest records first. Of equal matches the one named by the asked words wins, then the shorter text, since the
// asked words are more of what it says.
function pickBest(records: IndexedRecord<unknown>[], queryWords: QueryWord[], leastMatched: number): unknown[] {
  if (leastMatched === 0) {
    return [];
  }
  return records
    .map(({ record, nameWords, words }) => ({
      record,
      length: words.size,
      match: matchRecord(words, queryWords),
      nameMatch: matchRecord(nameWords, queryWords),
    }))
    .filter(({ match }) => match.matchedWords >= leastMatched)
    .sort(
      (one, other) =>
        other.match.matchedWords - one.match.matchedWords ||
        other.match.weight - one.match.weight ||
        other.nameMatch.weight - one.nameMatch.weight ||
        one.length - other.length,
    )
    .map(({ record }) => record);
}

function measureRarity(records: IndexedRecord<unknown>[], weights: WordWeights): number {
  const holders = records.filter(({ words }) => findBestWeight(words, weights) > 0).length;
  return holders === 0 ? 0 : Math.log(1 + records.length / holders);
}

function matchRecord(words: ReadonlySet<string>, queryWords: QueryWord[]): RecordMatch {
  const found = queryWords.reduce((match, { weights, rarity, answersAlone }) => {
    const best = findBestWeight(words, weights);
    return best === 0
      ? match
      : {
          matchedWords: match.matchedWords + 1,
          weight: match.weight + best * rarity,
          isAnswer: match.isAnswer || answersAlone,
        };
  }, NO_MATCH);
  return found.isAnswer ? found : NO_MATCH;
}

function findBestWeight(words: ReadonlySet<string>, weights: WordWeights): number {
  let best = 0;
  for (const word of words) {
    best = Math.max(best, weights.get(word) ?? 0);
  }
  return best;
}
