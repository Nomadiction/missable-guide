import type { KeyValueStorage } from '../libs/storage/keyValueStorage';

// Lets the given number of writes through and refuses the rest, as when the app closes in the middle of a save.
export function closeAfter(storage: KeyValueStorage, allowed: number): KeyValueStorage {
  let left = allowed;
  return {
    getItem: storage.getItem,
    setItem: (key, value) => {
      left -= 1;
      return left < 0 ? Promise.reject(new Error('closed')) : storage.setItem(key, value);
    },
  };
}
