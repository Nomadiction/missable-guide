import type { KeyValueStorage } from '../storage/keyValueStorage';
import { createPartStore, type PartFormat } from './createPartStore';

export interface DoneMarkStore {
  read: (storage: KeyValueStorage) => Promise<string[]>;
  write: (storage: KeyValueStorage, ids: string[]) => Promise<void>;
}

// A list of ids. The first of several parts ends with their number.
const ID_LIST: PartFormat = {
  parse: (value) => {
    const items: unknown[] = Array.isArray(value) ? value : [];
    return {
      entries: toEntries(items.filter((item) => typeof item === 'string')),
      partCount: items.find((item) => typeof item === 'number'),
    };
  },
  // Both numbers are the 1 of a done mark.
  join: Math.max,
  build: ({ entries, partCount }) => [...entries.keys(), ...(partCount === undefined ? [] : [partCount])],
};

// Reads and writes one list of done ids under its key, in up to maxParts values.
export function createDoneMarkStore(key: string, maxParts = 1): DoneMarkStore {
  const { read, write } = createPartStore(key, ID_LIST, maxParts);
  return {
    read: async (storage) => [...(await read(storage)).keys()],
    write: (storage, ids) => write(storage, toEntries(ids)),
  };
}

function toEntries(ids: string[]): Map<string, number> {
  return new Map(ids.map((id) => [id, 1]));
}
