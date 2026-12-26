import { SYNONYM_GROUPS } from './constants/searchWords';
import { cutWordEnding } from './cutWordEnding';
import type { StemByWord } from './indexRecords';
import { isMisspelling } from './isMisspelling';
import { transliterate } from './transliterate';

// How close a word of the guide is to the typed one. Another name of the thing outweighs a longer word that only starts
// the same: "авто" asks for cars before autosaves.
const MATCH_WEIGHTS = { same: 5, form: 4, synonym: 3, start: 2, inside: 1, misspelling: 1 };

// Fewer letters than this sit inside too many unrelated words: "порт" is in "спортзал".
const MIN_LENGTH_INSIDE_WORD = 5;

export type WordWeights = ReadonlyMap<string, number>;

// Every word of the guide the typed one may stand for, with its weight.
export function matchVocabulary(typed: string, stemByWord: StemByWord): WordWeights {
  const synonymStems = new Set([...collectSynonymStems(typed), transliterate(typed)]);
  const typedStem = cutWordEnding(typed);
  const weights = new Map<string, number>();
  for (const [word, wordStem] of stemByWord) {
    const weight = weighWord(typed, typedStem, synonymStems, word, wordStem);
    if (weight > 0) {
      weights.set(word, weight);
    }
  }
  return weights;
}

// Asked only for a word the guide does not know: "миссия" must not bring in "миссис".
export function matchMisspelled(typed: string, stemByWord: StemByWord): WordWeights {
  const typedStem = cutWordEnding(typed);
  const typedInLatin = transliterate(typed);
  const near = [...stemByWord].filter(
    ([word, wordStem]) =>
      isMisspelling(typed, word) || isMisspelling(typedStem, wordStem) || isMisspelling(typedInLatin, word),
  );
  return new Map(near.map(([word]) => [word, MATCH_WEIGHTS.misspelling]));
}

function weighWord(
  typed: string,
  typedStem: string,
  synonymStems: ReadonlySet<string>,
  word: string,
  wordStem: string,
): number {
  if (word === typed) {
    return MATCH_WEIGHTS.same;
  }
  if (wordStem === typedStem) {
    return MATCH_WEIGHTS.form;
  }
  if (synonymStems.has(wordStem)) {
    return MATCH_WEIGHTS.synonym;
  }
  if (word.startsWith(typed)) {
    return MATCH_WEIGHTS.start;
  }
  return typed.length >= MIN_LENGTH_INSIDE_WORD && word.includes(typed) ? MATCH_WEIGHTS.inside : 0;
}

function collectSynonymStems(typed: string): ReadonlySet<string> {
  const typedStem = cutWordEnding(typed);
  const groups = SYNONYM_GROUPS.map((group) => group.map(cutWordEnding)).filter((stems) => stems.includes(typedStem));
  return new Set(groups.flat());
}
