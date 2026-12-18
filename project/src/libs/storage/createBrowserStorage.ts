import type { KeyValueStorage } from './keyValueStorage';

// Settings must outlive the tab, as they do in CloudStorage, so they go to localStorage and not sessionStorage.
export function createBrowserStorage(storage: Storage = window.localStorage): KeyValueStorage {
  return {
    getItem: (key) => Promise.resolve(storage.getItem(key)),
    setItem: (key, value) => {
      storage.setItem(key, value);
      return Promise.resolve();
    },
  };
}
