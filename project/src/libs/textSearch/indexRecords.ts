import { cutWordEnding } from './cutWordEnding';
import { splitWords } from './splitWords';

export interface IndexedRecord<T> {
  record: T;
  nameWords: ReadonlySet<string>;
  words: ReadonlySet<string>;
}

export type RecordGroups = Record<string, IndexedRecord<unknown>[]>;

// Every word of the records with its stem, worked out once since each typed letter asks for all of them.
export type StemByWord = ReadonlyMap<string, string>;

export interface TextIndex<Groups extends RecordGroups> {
  groups: Groups;
  stemByWord: StemByWord;
}

// The first text of a record is its name, which outranks the same words said about another one.
export function indexRecords<T>(records: T[], readTexts: (record: T) => (string | undefined)[]): IndexedRecord<T>[] {
  return records.map((record) => {
    const [name = [], ...rest] = readTexts(record).map((text) => (text === undefined ? [] : splitWords(text)));
    return { record, nameWords: new Set(name), words: new Set([...name, ...rest.flat()]) };
  });
}

export function buildTextIndex<Groups extends RecordGroups>(groups: Groups): TextIndex<Groups> {
  const words = new Set(
    Object.values(groups)
      .flat()
      .flatMap((record) => [...record.words]),
  );
  return { groups, stemByWord: new Map([...words].map((word) => [word, cutWordEnding(word)])) };
}
