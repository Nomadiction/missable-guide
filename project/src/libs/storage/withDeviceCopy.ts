import { CLOUD_READ_TIMEOUT_MS, DEVICE_COPY_PREFIX } from './constants/deviceCopy';
import type { KeyValueStorage } from './keyValueStorage';
import { StaleCopyError } from './StaleCopyError';

// The copy of a value the cloud confirmed to be empty, so an empty record still opens offline.
const EMPTY_COPY = '';
const TIMED_OUT = Symbol('timed out');

// Keeps on the device the last value CloudStorage confirmed, so the app opens inside Telegram without a network. A
// value read from the copy may be older than the cloud's, so its next save first checks that the cloud still holds
// it and otherwise throws StaleCopyError, which keeps marks made on another device from being overwritten.
export function withDeviceCopy(cloud: KeyValueStorage, copy: Storage, ownerId: string): KeyValueStorage {
  const toCopyKey = (key: string) => `${DEVICE_COPY_PREFIX}${ownerId}:${key}`;
  // Keys last answered from the copy, with the value the app was given. A key stays here until the cloud answers a
  // read of it, so every save in between is checked, a queued one too.
  const servedFromCopy = new Map<string, string | null>();
  const readCopy = (key: string): string | null | undefined => {
    const saved = guardStorage(() => copy.getItem(toCopyKey(key)));
    return saved === null || saved === undefined ? undefined : saved || null;
  };
  const keepCopy = (key: string, value: string | null) => {
    guardStorage(() => copy.setItem(toCopyKey(key), value ?? EMPTY_COPY));
  };
  // Saves per key: a read that began before a save and ends after it carries the older value, so it leaves the copy.
  const saveCounts = new Map<string, number>();
  const readCloud = async (key: string) => {
    const savesBefore = saveCounts.get(key) ?? 0;
    const value = await cloud.getItem(key);
    if ((saveCounts.get(key) ?? 0) === savesBefore) {
      keepCopy(key, value);
    }
    return value;
  };
  const answerFresh = (key: string, value: string | null) => {
    servedFromCopy.delete(key);
    return value;
  };
  const serveCopy = (key: string, value: string | null) => {
    servedFromCopy.set(key, value);
    return value;
  };
  const checkCopyStillHeld = async (key: string) => {
    if (!servedFromCopy.has(key)) {
      return;
    }
    if ((await readCloud(key)) !== servedFromCopy.get(key)) {
      throw new StaleCopyError(key);
    }
  };
  return {
    getItem: async (key) => {
      const saved = readCopy(key);
      if (saved === undefined) {
        if (!navigator.onLine) {
          // Telegram does not answer without a network, so waiting would never end.
          throw new Error(`No network and no device copy of "${key}"`);
        }
        // With nothing to fall back to, a slow cloud is still the only answer.
        return answerFresh(key, await readCloud(key));
      }
      if (!navigator.onLine) {
        return serveCopy(key, saved);
      }
      const answer = await raceTimeout(readCloud(key)).catch((): typeof TIMED_OUT => TIMED_OUT);
      if (answer === TIMED_OUT) {
        return serveCopy(key, saved);
      }
      return answerFresh(key, answer);
    },
    setItem: async (key, value) => {
      if (!navigator.onLine) {
        // Telegram does not answer without a network, so the save fails at once and the player can retry later.
        throw new Error(`No network to save "${key}"`);
      }
      // Clearing a record is the player's own request, so it goes through whatever the other device wrote.
      if (value !== EMPTY_COPY) {
        await checkCopyStillHeld(key);
      }
      await cloud.setItem(key, value);
      saveCounts.set(key, (saveCounts.get(key) ?? 0) + 1);
      answerFresh(key, value);
      keepCopy(key, value);
    },
  };
}

async function raceTimeout<T>(reading: Promise<T>): Promise<T | typeof TIMED_OUT> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<typeof TIMED_OUT>((resolve) => {
    timer = setTimeout(() => resolve(TIMED_OUT), CLOUD_READ_TIMEOUT_MS);
  });
  try {
    return await Promise.race([reading, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

// A full or blocked localStorage only costs the offline copy, never the cloud value.
function guardStorage<T>(action: () => T): T | undefined {
  try {
    return action();
  } catch {
    return undefined;
  }
}
