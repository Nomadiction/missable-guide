import { StaleCopyError } from '../libs/storage/StaleCopyError';
import type { createMemoryStorage } from './memoryStorage';

type MemoryStorage = ReturnType<typeof createMemoryStorage>;

// A storage where another device writes `theirs` right before the first save under the key, so that save is refused as
// withDeviceCopy refuses it.
export function makeOtherDeviceWriteFirst(stored: MemoryStorage, theirs: string, key: string): MemoryStorage {
  let otherDeviceWrote = false;
  return {
    ...stored,
    setItem: async (savedKey, value) => {
      if (savedKey === key && !otherDeviceWrote) {
        otherDeviceWrote = true;
        stored.values.set(key, theirs);
        throw new StaleCopyError(key);
      }
      return stored.setItem(savedKey, value);
    },
  };
}
