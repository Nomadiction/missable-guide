import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createMemoryStorage } from '../../test/memoryStorage';
import { CLOUD_SILENCE_MS } from './constants/deviceCopy';
import { joinIdChanges } from './joins/joinIdChanges';
import type { KeyValueStorage } from './keyValueStorage';
import { useStoredRecord, type RecordRules } from './useStoredRecord';
import { withDeviceCopy } from './withDeviceCopy';

const KEY = 'marks';

const MARKS: RecordRules<string[]> = {
  read: async (storage) => JSON.parse((await storage.getItem(KEY)) ?? '[]') as string[],
  write: (storage, ids) => storage.setItem(KEY, JSON.stringify(ids)),
  join: joinIdChanges,
  empty: [],
};

const readCloud = (cloud: { values: Map<string, string> }) => JSON.parse(cloud.values.get(KEY) ?? '[]') as string[];

// One device of the player over the cloud all of them share.
async function openDevice(cloud: KeyValueStorage, rules = MARKS) {
  const storage = withDeviceCopy(cloud, null, '');
  const { result } = renderHook(() => useStoredRecord(storage, rules));
  await waitFor(() => expect(result.current.status).toBe('ready'));
  const mark = (id: string) => act(() => result.current.store([...result.current.latest.current, id]));
  return { result, mark };
}

function comeBackToApp() {
  return act(async () => void document.dispatchEvent(new Event('visibilitychange')));
}

describe('useStoredRecord', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('keeps the marks of two devices open at the same time', async () => {
    const cloud = createMemoryStorage({ [KEY]: '["first"]' });
    const phone = await openDevice(cloud);
    const desktop = await openDevice(cloud);
    await desktop.mark('desktop 1');
    await desktop.mark('desktop 2');
    await phone.mark('phone');
    expect(readCloud(cloud)).toEqual(['first', 'desktop 1', 'desktop 2', 'phone']);
    expect(phone.result.current.value).toEqual(['first', 'desktop 1', 'desktop 2', 'phone']);
    expect(phone.result.current.saveFailed).toBe(false);
  });

  it('shows the marks of another device when the player comes back to the app', async () => {
    const cloud = createMemoryStorage();
    const phone = await openDevice(cloud);
    const desktop = await openDevice(cloud);
    await desktop.mark('desktop');
    await comeBackToApp();
    await waitFor(() => expect(phone.result.current.value).toEqual(['desktop']));
  });

  it('clears the marks another device added meanwhile as well', async () => {
    const cloud = createMemoryStorage({ [KEY]: '["first"]' });
    const phone = await openDevice(cloud);
    const desktop = await openDevice(cloud);
    await desktop.mark('desktop');
    await act(() => phone.result.current.clear());
    expect(readCloud(cloud)).toEqual([]);
  });

  it('joins the marks of another device again once the clearing is stored', async () => {
    const cloud = createMemoryStorage({ [KEY]: '["first"]' });
    const phone = await openDevice(cloud);
    await act(() => phone.result.current.clear());
    const desktop = await openDevice(cloud);
    await desktop.mark('desktop');
    await phone.mark('phone');
    expect(readCloud(cloud)).toEqual(['desktop', 'phone']);
  });

  it('writes nothing after a failed look at the marks of another device until it has seen them', async () => {
    const cloud = createMemoryStorage({ [KEY]: '["first"]' });
    let failsParse = false;
    const storage = withDeviceCopy(cloud, null, '');
    // The storage answers and the record still fails, as when a later part of it does not come.
    const rules = {
      ...MARKS,
      read: async (from: KeyValueStorage) => {
        const ids = await MARKS.read(from);
        if (failsParse) throw new Error('the second part did not come');
        return ids;
      },
    };
    const { result } = renderHook(() => useStoredRecord(storage, rules));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    cloud.values.set(KEY, '["first","desktop"]');
    failsParse = true;
    await comeBackToApp();
    failsParse = false;
    await act(() => result.current.store(['first', 'phone']));
    expect(readCloud(cloud)).toEqual(['first', 'desktop', 'phone']);
  });

  // A cloud that keeps what it is given and whose answer may get lost on the way back.
  function loseAnswers(cloud: ReturnType<typeof createMemoryStorage>) {
    const state = { isLost: false };
    const storage: KeyValueStorage = {
      getItem: cloud.getItem,
      setItem: async (key, value) => {
        await cloud.setItem(key, value);
        if (state.isLost) throw new Error('the answer got lost');
      },
    };
    return { state, storage };
  }

  it('knows its own mark in the cloud when the answer to its save got lost, so the mark can be taken back', async () => {
    const cloud = createMemoryStorage();
    const { state, storage } = loseAnswers(cloud);
    const phone = await openDevice(storage);
    state.isLost = true;
    await act(() => phone.result.current.store(['a']).catch(() => undefined));
    expect(readCloud(cloud)).toEqual(['a']);
    state.isLost = false;
    await act(() => phone.result.current.store([]));
    expect(readCloud(cloud)).toEqual([]);
  });

  it('knows its own marks in the cloud also when they come back in another order', async () => {
    const cloud = createMemoryStorage({ [KEY]: '["b"]' });
    const { state, storage } = loseAnswers(cloud);
    const sorting = { ...MARKS, read: async (from: KeyValueStorage) => (await MARKS.read(from)).sort() };
    const phone = await openDevice(storage, sorting);
    state.isLost = true;
    await act(() => phone.result.current.store(['b', 'a']).catch(() => undefined));
    state.isLost = false;
    await act(() => phone.result.current.store(['b']));
    expect(readCloud(cloud)).toEqual(['b']);
  });

  it('puts back a mark that an older save of its own erased by landing late, once the player returns', async () => {
    const cloud = createMemoryStorage();
    const { state, storage } = loseAnswers(cloud);
    const phone = await openDevice(storage);
    state.isLost = true;
    await act(() => phone.result.current.store(['a']).catch(() => undefined));
    state.isLost = false;
    // Still on its way: the save after it overtakes it.
    cloud.values.delete(KEY);
    await phone.mark('b');
    expect(readCloud(cloud)).toEqual(['a', 'b']);
    cloud.values.set(KEY, '["a"]');
    await comeBackToApp();
    await waitFor(() => expect(readCloud(cloud)).toEqual(['a', 'b']));
    expect(phone.result.current.value).toEqual(['a', 'b']);
  });

  it('says a save failed when the cloud never answers it, and keeps every mark for the retry', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const cloud = createMemoryStorage();
    let isSilent = true;
    const phone = await openDevice({
      getItem: cloud.getItem,
      setItem: (key, value) => (isSilent ? new Promise(() => {}) : cloud.setItem(key, value)),
    });
    act(() => {
      phone.result.current.store(['a']).catch(() => undefined);
      phone.result.current.store(['a', 'b']).catch(() => undefined);
    });
    await act(() => vi.advanceTimersByTimeAsync(CLOUD_SILENCE_MS));
    expect(phone.result.current.saveFailed).toBe(true);
    isSilent = false;
    await act(async () => phone.result.current.resave());
    await waitFor(() => expect(phone.result.current.saveFailed).toBe(false));
    expect(readCloud(cloud)).toEqual(['a', 'b']);
  });

  describe('a value that counts only once stored', () => {
    // A cloud whose saves can be made to fail before they arrive.
    async function openFailingDevice(cloud: ReturnType<typeof createMemoryStorage>) {
      const state = { isFailing: false };
      const device = await openDevice({
        getItem: cloud.getItem,
        setItem: (key, value) => (state.isFailing ? Promise.reject(new Error('timeout')) : cloud.setItem(key, value)),
      });
      return { state, ...device };
    }

    it('replaces the record whole, whatever another device added meanwhile', async () => {
      const cloud = createMemoryStorage({ [KEY]: '["first"]' });
      const phone = await openDevice(cloud);
      const desktop = await openDevice(cloud);
      await desktop.mark('desktop');
      await act(() => phone.result.current.storeBeforeShowing(['new']));
      expect(readCloud(cloud)).toEqual(['new']);
      expect(phone.result.current.value).toEqual(['new']);
      // The next change is told from the replacement, not from what was there before it.
      cloud.values.set(KEY, '["new","later"]');
      await act(() => phone.result.current.store([]));
      expect(readCloud(cloud)).toEqual(['later']);
    });

    it('leaves the old value in use when it fails, and joins what it found of another device later', async () => {
      const cloud = createMemoryStorage({ [KEY]: '["first"]' });
      const phone = await openFailingDevice(cloud);
      const desktop = await openDevice(cloud);
      await desktop.mark('desktop');
      phone.state.isFailing = true;
      await act(() => phone.result.current.storeBeforeShowing(['new']).catch(() => undefined));
      expect(phone.result.current.value).toEqual(['first']);
      phone.state.isFailing = false;
      await phone.mark('phone');
      expect(readCloud(cloud)).toEqual(['first', 'desktop', 'phone']);
    });

    it('does not bring back what another device cleared after a clearing failed here', async () => {
      const cloud = createMemoryStorage({ [KEY]: '["first"]' });
      const phone = await openFailingDevice(cloud);
      phone.state.isFailing = true;
      await act(() => phone.result.current.storeBeforeShowing([]).catch(() => undefined));
      phone.state.isFailing = false;
      cloud.values.set(KEY, '[]');
      await comeBackToApp();
      await waitFor(() => expect(phone.result.current.value).toEqual([]));
      expect(readCloud(cloud)).toEqual([]);
    });

    it('takes no change of the old value while it is being stored', async () => {
      const cloud = createMemoryStorage({ [KEY]: '["first"]' });
      const answers: (() => void)[] = [];
      const phone = await openDevice({
        getItem: cloud.getItem,
        setItem: async (key, value) => {
          await new Promise<void>((resolve) => answers.push(resolve));
          await cloud.setItem(key, value);
        },
      });
      const stored = phone.result.current.storeBeforeShowing([]);
      await waitFor(() => expect(answers).toHaveLength(1));
      await phone.mark('phone');
      await act(async () => {
        answers[0]?.();
        await stored;
      });
      expect(phone.result.current.value).toEqual([]);
      expect(answers).toHaveLength(1);
      expect(readCloud(cloud)).toEqual([]);
    });
  });

  it('does not take the work of another device for a save of its own that was never sent', async () => {
    const cloud = createMemoryStorage({ [KEY]: '["first"]' });
    const phone = await openDevice(cloud);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await act(() => phone.result.current.store(['first', 'a']).catch(() => undefined));
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    await act(() => phone.result.current.store(['first']));
    cloud.values.set(KEY, '["first","a"]');
    await comeBackToApp();
    await waitFor(() => expect(phone.result.current.value).toEqual(['first', 'a']));
    expect(readCloud(cloud)).toEqual(['first', 'a']);
  });
});
