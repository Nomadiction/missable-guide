import type { KeyValueStorage } from './keyValueStorage';
import { StaleCopyError } from './StaleCopyError';

// Settings, marks and bookmarks must outlive the tab, as they do in CloudStorage, so they go to localStorage. A browser
// that blocks it leaves only the memory of the page, which is still enough to read the guide.
export function createBrowserStorage(storage: Storage | null): KeyValueStorage {
  const memory = new Map<string, string>();
  const read = (key: string) => (storage ? storage.getItem(key) : (memory.get(key) ?? null));
  // The value of each key this tab was last given or has saved, so it does not write over the marks of another tab.
  const known = new Map<string, string | null>();
  return {
    getItem: async (key) => {
      const value = read(key);
      known.set(key, value);
      return value;
    },
    setItem: async (key, value) => {
      // An empty value clears the record, which the player may do whatever the other tab wrote.
      if (value !== '' && known.has(key) && known.get(key) !== read(key)) {
        throw new StaleCopyError(key);
      }
      if (storage) {
        storage.setItem(key, value);
      } else {
        memory.set(key, value);
      }
      known.set(key, value);
    },
  };
}
