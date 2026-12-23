import type { KeyValueStorage } from '../storage/keyValueStorage';

export interface DoneMarkStore {
  read: (storage: KeyValueStorage) => Promise<string[]>;
  write: (storage: KeyValueStorage, ids: string[]) => Promise<void>;
}

// Reads and writes one list of done ids under its key.
export function createDoneMarkStore(key: string): DoneMarkStore {
  return {
    read: async (storage) => parseIds(await storage.getItem(key)),
    write: (storage, ids) => storage.setItem(key, JSON.stringify(ids)),
  };
}

// A record that cannot be read as a list of ids is treated as none, so a broken value never blocks the screen.
function parseIds(stored: string | null): string[] {
  if (!stored) {
    return [];
  }
  try {
    const value: unknown = JSON.parse(stored);
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}
