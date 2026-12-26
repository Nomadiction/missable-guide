import { CLOUD_READ_TIMEOUT_MS, CLOUD_SILENCE_MS, DEVICE_COPY_PREFIX } from './constants/deviceCopy';
import type { KeyValueStorage } from './keyValueStorage';
import { NotSentError } from './NotSentError';
import { StaleCopyError } from './StaleCopyError';

// The copy of a value the cloud confirmed to be empty, so an empty record still opens offline.
const EMPTY_COPY = '';
const TIMED_OUT = Symbol('timed out');

// CloudStorage made safe to rely on. The last value it confirmed is kept on the device, so the app opens inside
// Telegram without a network. A save first checks that the cloud still holds the value the app was given and otherwise
// throws StaleCopyError, which keeps marks made on another device from being overwritten. Telegram may never answer
// at all, so every request has a limit. Without a device to keep copies on, only the copies are missing.
export function withDeviceCopy(cloud: KeyValueStorage, copy: Storage | null, ownerId: string): KeyValueStorage {
  const toCopyKey = (key: string) => `${DEVICE_COPY_PREFIX}${ownerId}:${key}`;
  // The value of each key the app was last given or has saved.
  const known = new Map<string, string | null>();
  const readCopy = (key: string): string | null | undefined => {
    const saved = guardStorage(() => copy?.getItem(toCopyKey(key)));
    return saved === null || saved === undefined ? undefined : saved || null;
  };
  const keepCopy = (key: string, value: string | null) => {
    guardStorage(() => copy?.setItem(toCopyKey(key), value ?? EMPTY_COPY));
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
  const give = (key: string, value: string | null) => {
    known.set(key, value);
    return value;
  };
  const checkCloudStillHolds = async (key: string) => {
    if (known.has(key) && (await waitForAnswer(readCloud(key), key)) !== known.get(key)) {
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
        return give(key, await waitForAnswer(readCloud(key), key));
      }
      if (!navigator.onLine) {
        return give(key, saved);
      }
      const answer = await raceTimeout(readCloud(key), CLOUD_READ_TIMEOUT_MS).catch((): typeof TIMED_OUT => TIMED_OUT);
      return give(key, answer === TIMED_OUT ? saved : answer);
    },
    setItem: async (key, value) => {
      if (!navigator.onLine) {
        // Telegram does not answer without a network, so the save fails at once and the player can retry later.
        throw new NotSentError(key);
      }
      // Clearing a record is the player's own request, so it goes through whatever the other device wrote.
      if (value !== EMPTY_COPY) {
        await checkCloudStillHolds(key);
      }
      await waitForAnswer(cloud.setItem(key, value), key);
      saveCounts.set(key, (saveCounts.get(key) ?? 0) + 1);
      give(key, value);
      keepCopy(key, value);
    },
  };
}

// A save that got no answer may still land later. The next check then finds a value the app does not know, and the
// record is read again.
async function waitForAnswer<T>(request: Promise<T>, key: string): Promise<T> {
  const answer = await raceTimeout(request, CLOUD_SILENCE_MS);
  if (answer === TIMED_OUT) {
    throw new Error(`No answer from CloudStorage about "${key}"`);
  }
  return answer;
}

async function raceTimeout<T>(request: Promise<T>, limitMs: number): Promise<T | typeof TIMED_OUT> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<typeof TIMED_OUT>((resolve) => {
    timer = setTimeout(() => resolve(TIMED_OUT), limitMs);
  });
  try {
    return await Promise.race([request, timeout]);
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
