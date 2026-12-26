import type { KeyValueStorage } from '../storage/keyValueStorage';
import { createPartStore, type PartFormat } from './createPartStore';

// Whole numbers from 0 by id: how many items of a collection, or which steps of a guide as bits.
export type Counts = Record<string, number>;

export interface CountStore {
  read: (storage: KeyValueStorage) => Promise<Counts>;
  write: (storage: KeyValueStorage, counts: Counts) => Promise<void>;
}

// Stands beside the ids in the first of several parts. No id has an underscore, and an app that knows only one value
// takes it for one more count and writes it back, so the other parts are found again. scripts/id_stability.py measures
// the room it takes.
const PART_COUNT_KEY = '_parts';

interface CountStoreOptions {
  maxParts?: number;
  // The number of an id that two parts hold.
  join?: (one: number, other: number) => number;
}

const NUMBERS_BY_ID: Omit<PartFormat, 'join'> = {
  parse: (value) => {
    const { [PART_COUNT_KEY]: partCount, ...counts } = pickCounts(value);
    return { entries: new Map(Object.entries(counts)), partCount };
  },
  build: ({ entries, partCount }) => ({
    ...Object.fromEntries(entries),
    ...(partCount === undefined ? {} : { [PART_COUNT_KEY]: partCount }),
  }),
};

// Reads and writes the numbers under one key, in up to maxParts values.
export function createCountStore(key: string, { maxParts = 1, join = Math.max }: CountStoreOptions = {}): CountStore {
  const { read, write } = createPartStore(key, { ...NUMBERS_BY_ID, join }, maxParts);
  return {
    read: async (storage) => Object.fromEntries(await read(storage)),
    write: (storage, counts) => write(storage, new Map(Object.entries(counts))),
  };
}

function pickCounts(value: unknown): Counts {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, number] => Number.isInteger(entry[1]) && (entry[1] as number) >= 0,
    ),
  );
}
