import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createMemoryStorage } from '../../test/memoryStorage';
import type { KeyValueStorage } from '../storage/keyValueStorage';
import { StaleCopyError } from '../storage/StaleCopyError';
import { withDeviceCopy } from '../storage/withDeviceCopy';
import { CLOUD_VALUE_LIMIT } from '../telegram/constants/cloudStorage';
import { createDoneMarkStore } from './createDoneMarkStore';

const KEY = 'done_things_v1';
const { read, write } = createDoneMarkStore(KEY);

describe('createDoneMarkStore', () => {
  it('reads back what it wrote, under a key of its own', async () => {
    const storage = createMemoryStorage();
    await write(storage, ['first', 'second']);
    expect(await read(storage)).toEqual(['first', 'second']);
    expect([...storage.values.keys()]).toEqual([KEY]);
  });

  it('keeps the ids and drops the rest', async () => {
    const stored = JSON.stringify(['first', 7, null, 'second']);
    expect(await read(createMemoryStorage({ [KEY]: stored }))).toEqual(['first', 'second']);
  });

  it.each([
    ['missing', undefined],
    ['not JSON', '[not json'],
    ['an object', '{"first": true}'],
  ])('reads a record that is %s as no marks', async (_, stored) => {
    const storage = createMemoryStorage(stored === undefined ? {} : { [KEY]: stored });
    expect(await read(storage)).toEqual([]);
  });
});

describe('createDoneMarkStore with parts', () => {
  const PARTS = [KEY, `${KEY}_2`, `${KEY}_3`, `${KEY}_4`];
  const store = createDoneMarkStore(KEY, PARTS.length);
  // 60 characters with the quotes and the comma, so 68 ids fill one part.
  const buildIds = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, index) => `${from + index}`.padStart(57, 'p'));
  const readAfresh = (storage: KeyValueStorage) => createDoneMarkStore(KEY, PARTS.length).read(storage);
  // Lets the given number of writes through and refuses the rest, as when the app closes in the middle of a save.
  const closeAfter = (storage: KeyValueStorage, allowed: number): KeyValueStorage => {
    let left = allowed;
    return {
      getItem: storage.getItem,
      setItem: (key, value) => {
        left -= 1;
        return left < 0 ? Promise.reject(new Error('closed')) : storage.setItem(key, value);
      },
    };
  };

  it('keeps marks that fit one value just as a store without parts does', async () => {
    const storage = createMemoryStorage();
    await store.write(storage, ['first', 'second']);
    expect([...storage.values]).toEqual([[KEY, '["first","second"]']]);
  });

  it.each([68, 69, 150, 260])('reads back %i long ids, no value over the limit', async (count) => {
    const storage = createMemoryStorage();
    await store.write(storage, buildIds(1, count));
    expect(await readAfresh(storage)).toEqual(buildIds(1, count));
    expect(Math.max(...[...storage.values.values()].map((value) => value.length))).toBeLessThanOrEqual(
      CLOUD_VALUE_LIMIT,
    );
  });

  it('asks only for the parts there are, so a player with few marks waits for one answer', async () => {
    const storage = createMemoryStorage({ [KEY]: '["first"]' });
    const getItem = vi.spyOn(storage, 'getItem');
    await store.read(storage);
    expect(getItem.mock.calls).toEqual([[KEY]]);
  });

  it('writes only the part that holds the mark, and fills the room a mark leaves', async () => {
    const storage = createMemoryStorage();
    const ids = buildIds(1, 150);
    await store.write(storage, ids);
    const setItem = vi.spyOn(storage, 'setItem');
    const rest = ids.filter((id) => id !== ids[80]);
    await store.write(storage, rest);
    await store.write(storage, [...rest, ...buildIds(500, 500)]);
    expect(setItem.mock.calls.map(([key]) => key)).toEqual([PARTS[1], PARTS[1]]);
  });

  it('leaves no mark in any part after a reset, also when the parts were never read', async () => {
    const storage = createMemoryStorage();
    await store.write(storage, buildIds(1, 260));
    await createDoneMarkStore(KEY, PARTS.length).write(storage, []);
    expect([...storage.values]).toEqual(PARTS.map((name) => [name, '[]']));
    expect(await readAfresh(storage)).toEqual([]);
  });

  it('never keeps marks out of sight when the app closes in the middle of a reset', async () => {
    const storage = createMemoryStorage();
    await store.write(storage, buildIds(1, 100));
    const closing = closeAfter(storage, 1);
    const { read: readClosing, write: writeClosing } = createDoneMarkStore(KEY, PARTS.length);
    await readClosing(closing);
    await expect(writeClosing(closing, [])).rejects.toThrow('closed');
    const seen = await readAfresh(storage);
    const held = PARTS.flatMap((name) => JSON.parse(storage.values.get(name) ?? '[]') as unknown[]);
    expect(seen).toEqual(held.filter((item) => typeof item === 'string'));
  });

  // The first id stands in the first part, so its new name goes to a later one when it is longer than the room left.
  it.each([
    ['a mark is taken back', 137, buildIds(2, 137)],
    ['a new mark needs a new part', 68, buildIds(1, 69)],
    ['a mark gets a longer name', 137, [...buildIds(2, 137), 'renamed'.padEnd(90, '-')]],
    ['many marks come at once', 60, buildIds(1, 260)],
  ])('loses no mark when the app closes at any point of a save and %s', async (_, countBefore, next) => {
    const before = buildIds(1, countBefore);
    const kept = before.filter((id) => next.includes(id));
    for (const allowed of [0, 1, 2, 3, 4]) {
      const storage = createMemoryStorage();
      await store.write(storage, before);
      const closing = closeAfter(storage, allowed);
      const { read: readClosing, write: writeClosing } = createDoneMarkStore(KEY, PARTS.length);
      await readClosing(closing);
      await writeClosing(closing, next).catch(() => undefined);
      const stored = await readAfresh(storage);
      expect(stored).toEqual(expect.arrayContaining(kept));
      const renamed = next.filter((id) => id.startsWith('renamed'));
      expect(renamed.length === 0 || stored.some((id) => id === before[0] || renamed.includes(id))).toBe(true);
    }
  });

  it('stores after a failed save what that save left out', async () => {
    const storage = createMemoryStorage();
    let isOffline = true;
    const shaky: KeyValueStorage = {
      getItem: storage.getItem,
      setItem: (key, value) =>
        isOffline && key !== KEY ? Promise.reject(new Error('offline')) : storage.setItem(key, value),
    };
    await store.read(shaky);
    await expect(store.write(shaky, buildIds(1, 100))).rejects.toThrow('offline');
    isOffline = false;
    await store.write(shaky, buildIds(1, 100));
    expect(await readAfresh(storage)).toEqual(buildIds(1, 100));
  });

  it('fails the whole read when one part does not answer, so nothing is written over it', async () => {
    const storage = createMemoryStorage();
    await store.write(storage, buildIds(1, 100));
    const broken = {
      ...storage,
      getItem: (key: string) => (key === KEY ? storage.getItem(key) : Promise.reject(new Error('offline'))),
    };
    await expect(store.read(broken)).rejects.toThrow('offline');
  });

  it('refuses more marks than its parts hold and leaves the stored ones as they are', async () => {
    const storage = createMemoryStorage({ [KEY]: '["first"]' });
    await store.read(storage);
    await expect(store.write(storage, buildIds(1, 300))).rejects.toThrow(KEY);
    expect([...storage.values]).toEqual([[KEY, '["first"]']]);
  });

  describe('on a device that opened offline while another one was marking', () => {
    const openOffline = async (cloud: KeyValueStorage) => {
      const phone = withDeviceCopy(cloud, localStorage, 'player');
      await createDoneMarkStore(KEY, PARTS.length).read(phone);
      const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
      const reopened = withDeviceCopy(cloud, localStorage, 'player');
      const phoneStore = createDoneMarkStore(KEY, PARTS.length);
      await phoneStore.read(reopened);
      onLine.mockReturnValue(true);
      return { save: (ids: string[]) => phoneStore.write(reopened, ids) };
    };

    beforeEach(() => localStorage.clear());

    it.each([
      ['a mark here needs the part that device has added', 68, buildIds(1, 69), 71],
      ['a mark here leaves a part that device has added to', 69, buildIds(1, 68), 72],
    ])('writes over none of its marks when %s', async (_, countBefore, next, countElsewhere) => {
      const cloud = createMemoryStorage();
      await store.write(cloud, buildIds(1, countBefore));
      const phone = await openOffline(cloud);
      const elsewhere = [...buildIds(1, countBefore), ...buildIds(200, 200 + countElsewhere - countBefore - 1)];
      await store.write(cloud, elsewhere);
      await expect(phone.save(next)).rejects.toThrow(StaleCopyError);
      expect(await readAfresh(cloud)).toEqual(elsewhere);
    });
  });
});
