import { afterEach, describe, expect, it, vi } from 'vitest';

import { createMemoryStorage } from '../../test/memoryStorage';
import { CLOUD_READ_TIMEOUT_MS, CLOUD_SILENCE_MS, DEVICE_COPY_PREFIX } from './constants/deviceCopy';
import type { KeyValueStorage } from './keyValueStorage';
import { StaleCopyError } from './StaleCopyError';
import { withDeviceCopy } from './withDeviceCopy';

const KEY = 'progress_v1';
const OWNER = '42';
const COPY_KEY = `${DEVICE_COPY_PREFIX}${OWNER}:${KEY}`;

const failingCloud: KeyValueStorage = {
  getItem: () => Promise.reject(new Error('offline')),
  setItem: () => Promise.reject(new Error('offline')),
};

// A cloud whose reads answer only when the test says so, as a slow network does.
function createSlowCloud(initial: Record<string, string> = {}) {
  const memory = createMemoryStorage(initial);
  const pending: (() => void)[] = [];
  const cloud: KeyValueStorage = {
    getItem: (key) => new Promise((resolve) => pending.push(() => resolve(memory.getItem(key)))),
    setItem: memory.setItem,
  };
  return { cloud, memory, answerAll: () => pending.splice(0).forEach((answer) => answer()) };
}

function wrap(cloud: KeyValueStorage) {
  return withDeviceCopy(cloud, localStorage, OWNER);
}

describe('withDeviceCopy', () => {
  afterEach(() => {
    localStorage.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('answers from the cloud and keeps what it said on the device', async () => {
    expect(await wrap(createMemoryStorage({ [KEY]: 'cloud' })).getItem(KEY)).toBe('cloud');
    expect(localStorage.getItem(COPY_KEY)).toBe('cloud');
  });

  it('keeps an empty cloud value as an empty copy, so an unmarked record still opens offline', async () => {
    await wrap(createMemoryStorage()).getItem(KEY);
    expect(localStorage.getItem(COPY_KEY)).toBe('');
    expect(await wrap(failingCloud).getItem(KEY)).toBeNull();
  });

  it('keeps the copy of each Telegram user apart', async () => {
    await withDeviceCopy(createMemoryStorage({ [KEY]: 'other user' }), localStorage, '7').getItem(KEY);
    await expect(wrap(failingCloud).getItem(KEY)).rejects.toThrow('offline');
  });

  it('fails at once when the device is offline and has no copy, as Telegram would never answer', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await expect(wrap(createSlowCloud().cloud).getItem(KEY)).rejects.toThrow(/no device copy/);
  });

  it('answers from the copy at once when the device is offline', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    localStorage.setItem(COPY_KEY, 'saved');
    const { cloud } = createSlowCloud({ [KEY]: 'cloud' });
    expect(await wrap(cloud).getItem(KEY)).toBe('saved');
  });

  it('answers from the copy when the cloud fails', async () => {
    localStorage.setItem(COPY_KEY, 'saved');
    expect(await wrap(failingCloud).getItem(KEY)).toBe('saved');
  });

  it('leaves no timer behind when the cloud answers before the timeout', async () => {
    vi.useFakeTimers();
    localStorage.setItem(COPY_KEY, 'saved');
    expect(await wrap(createMemoryStorage({ [KEY]: 'cloud' })).getItem(KEY)).toBe('cloud');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('answers from the copy when the cloud stays silent past the timeout', async () => {
    vi.useFakeTimers();
    localStorage.setItem(COPY_KEY, 'saved');
    const read = wrap(createSlowCloud().cloud).getItem(KEY);
    await vi.advanceTimersByTimeAsync(CLOUD_READ_TIMEOUT_MS);
    await expect(read).resolves.toBe('saved');
  });

  it('keeps the saved value in the copy when a read that timed out before the save answers after it', async () => {
    vi.useFakeTimers();
    localStorage.setItem(COPY_KEY, 'old');
    const memory = createMemoryStorage({ [KEY]: 'old' });
    let answerFirstRead: (() => void) | undefined;
    let reads = 0;
    const cloud: KeyValueStorage = {
      // The first read takes the value of its moment and answers late, later ones answer at once.
      getItem: async (key) => {
        reads += 1;
        if (reads > 1) {
          return memory.getItem(key);
        }
        const value = await memory.getItem(key);
        return new Promise((resolve) => (answerFirstRead = () => resolve(value)));
      },
      setItem: memory.setItem,
    };
    const storage = wrap(cloud);
    const read = storage.getItem(KEY);
    await vi.advanceTimersByTimeAsync(CLOUD_READ_TIMEOUT_MS);
    await expect(read).resolves.toBe('old');
    await storage.setItem(KEY, 'new');
    answerFirstRead?.();
    await vi.advanceTimersByTimeAsync(0);
    expect(localStorage.getItem(COPY_KEY)).toBe('new');
  });

  it('waits for a slow cloud past the timeout when the device has no copy', async () => {
    vi.useFakeTimers();
    const slow = createSlowCloud({ [KEY]: 'cloud' });
    const read = wrap(slow.cloud).getItem(KEY);
    await vi.advanceTimersByTimeAsync(CLOUD_READ_TIMEOUT_MS * 2);
    slow.answerAll();
    await expect(read).resolves.toBe('cloud');
  });

  it('stops waiting for a cloud that never answers a read or a save', async () => {
    vi.useFakeTimers();
    const silent: KeyValueStorage = { getItem: () => new Promise(() => {}), setItem: () => new Promise(() => {}) };
    const requests = Promise.allSettled([wrap(silent).getItem(KEY), wrap(silent).setItem(KEY, 'new')]);
    await vi.advanceTimersByTimeAsync(CLOUD_SILENCE_MS);
    expect((await requests).map(({ status }) => status)).toEqual(['rejected', 'rejected']);
    expect(localStorage.getItem(COPY_KEY)).toBeNull();
  });

  it('refuses to save over a value another device changed after the cloud answered', async () => {
    const cloud = createMemoryStorage({ [KEY]: 'old' });
    const storage = wrap(cloud);
    await storage.getItem(KEY);
    cloud.values.set(KEY, 'from another device');
    await expect(storage.setItem(KEY, 'old plus a mark')).rejects.toThrow(StaleCopyError);
    expect(cloud.values.get(KEY)).toBe('from another device');
  });

  it('works without a device to keep copies on', async () => {
    const cloud = createMemoryStorage({ [KEY]: 'cloud' });
    const storage = withDeviceCopy(cloud, null, '');
    expect(await storage.getItem(KEY)).toBe('cloud');
    await storage.setItem(KEY, 'new');
    expect(cloud.values.get(KEY)).toBe('new');
  });

  it('fails when neither the cloud nor the device has the value', async () => {
    await expect(wrap(failingCloud).getItem(KEY)).rejects.toThrow('offline');
  });

  it('writes the copy only after the cloud took the value', async () => {
    const cloud = createMemoryStorage();
    await wrap(cloud).setItem(KEY, 'new');
    expect(cloud.values.get(KEY)).toBe('new');
    expect(localStorage.getItem(COPY_KEY)).toBe('new');
  });

  it('keeps the old copy when the cloud rejects a save, so the save is seen to fail', async () => {
    localStorage.setItem(COPY_KEY, 'old');
    await expect(wrap(failingCloud).setItem(KEY, 'new')).rejects.toThrow('offline');
    expect(localStorage.getItem(COPY_KEY)).toBe('old');
  });

  it('refuses to save over a value another device changed after the copy answered', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    localStorage.setItem(COPY_KEY, 'old');
    const cloud = createMemoryStorage({ [KEY]: 'from another device' });
    const storage = wrap(cloud);
    await storage.getItem(KEY);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    await expect(storage.setItem(KEY, 'old plus a mark')).rejects.toThrow(StaleCopyError);
    expect(cloud.values.get(KEY)).toBe('from another device');
    // A save queued behind the refused one is refused too, until the record is read again.
    await expect(storage.setItem(KEY, 'old plus two marks')).rejects.toThrow(StaleCopyError);
    expect(await storage.getItem(KEY)).toBe('from another device');
    await storage.setItem(KEY, 'fresh plus a mark');
    expect(cloud.values.get(KEY)).toBe('fresh plus a mark');
  });

  it('lets the player clear a record read from the copy whatever the other device wrote', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    localStorage.setItem(COPY_KEY, 'old');
    const cloud = createMemoryStorage({ [KEY]: 'from another device' });
    const storage = wrap(cloud);
    await storage.getItem(KEY);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    await storage.setItem(KEY, '');
    expect(cloud.values.get(KEY)).toBe('');
  });

  it('checks again after a save that the cloud rejected', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    localStorage.setItem(COPY_KEY, 'same');
    const memory = createMemoryStorage({ [KEY]: 'same' });
    let rejectNext = true;
    const cloud: KeyValueStorage = {
      getItem: memory.getItem,
      setItem: (key, value) => (rejectNext ? Promise.reject(new Error('offline')) : memory.setItem(key, value)),
    };
    const storage = wrap(cloud);
    await storage.getItem(KEY);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    await expect(storage.setItem(KEY, 'same plus a mark')).rejects.toThrow('offline');
    rejectNext = false;
    memory.values.set(KEY, 'from another device');
    await expect(storage.setItem(KEY, 'same plus a mark')).rejects.toThrow(StaleCopyError);
  });

  it('saves over a copy the cloud still holds', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    localStorage.setItem(COPY_KEY, 'same');
    const cloud = createMemoryStorage({ [KEY]: 'same' });
    const storage = wrap(cloud);
    await storage.getItem(KEY);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    await storage.setItem(KEY, 'same plus a mark');
    expect(cloud.values.get(KEY)).toBe('same plus a mark');
  });

  it('refuses at once any save while the device is offline, even of a record read from the cloud', async () => {
    const storage = wrap(createMemoryStorage({ [KEY]: 'fresh' }));
    await storage.getItem(KEY);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await expect(storage.setItem(KEY, 'fresh plus a mark')).rejects.toThrow(/No network/);
  });
});
