import type { KeyValueStorage } from '../storage/keyValueStorage';

// Whole numbers from 0 by id: how many items of a collection, or which steps of a guide as bits.
export type Counts = Record<string, number>;

export interface CountStore {
  read: (storage: KeyValueStorage) => Promise<Counts>;
  write: (storage: KeyValueStorage, counts: Counts) => Promise<void>;
}

// Reads and writes the numbers under one key. A record that cannot be read as numbers is treated as none, so a broken
// value never blocks the screen.
export function createCountStore(key: string): CountStore {
  return {
    read: async (storage) => {
      const stored = await storage.getItem(key);
      if (!stored) {
        return {};
      }
      try {
        return parseCounts(JSON.parse(stored));
      } catch {
        return {};
      }
    },
    write: (storage, counts) => storage.setItem(key, JSON.stringify(counts)),
  };
}

function parseCounts(value: unknown): Counts {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, number] => Number.isInteger(entry[1]) && (entry[1] as number) >= 0,
    ),
  );
}
