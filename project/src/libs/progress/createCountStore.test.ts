import { describe, expect, it } from 'vitest';

import { createMemoryStorage } from '../../test/memoryStorage';
import { closeAfter } from '../../test/closeAfter';
import type { KeyValueStorage } from '../storage/keyValueStorage';
import { CLOUD_VALUE_LIMIT } from '../telegram/constants/cloudStorage';
import { PROGRESS_KEY } from './constants/progressKey';
import { createCountStore } from './createCountStore';

const { read, write } = createCountStore(PROGRESS_KEY);

describe('createCountStore', () => {
  it('reads back what it wrote', async () => {
    const storage = createMemoryStorage();
    await write(storage, { cards: 3, flamingos: 0 });
    expect(await read(storage)).toEqual({ cards: 3, flamingos: 0 });
  });

  it('reads no marks before the first one', async () => {
    expect(await read(createMemoryStorage())).toEqual({});
  });

  it('keeps whole counts from zero up and drops the rest', async () => {
    const stored = JSON.stringify({ cards: 2, minus: -1, half: 1.5, word: 'three', none: null });
    expect(await read(createMemoryStorage({ [PROGRESS_KEY]: stored }))).toEqual({ cards: 2 });
  });

  it.each([
    ['not JSON', '{not json'],
    ['a list', '[1, 2]'],
    ['a number', '7'],
  ])('reads a record that is %s as no marks', async (_, stored) => {
    expect(await read(createMemoryStorage({ [PROGRESS_KEY]: stored }))).toEqual({});
  });
});

describe('createCountStore with parts', () => {
  const SECOND_PART = `${PROGRESS_KEY}_2`;
  const openStore = () => createCountStore(PROGRESS_KEY, { maxParts: 2 });
  // 60 characters with the quotes, the colon, the number and the comma, so 68 of them fill one part.
  const buildCounts = (count: number, number = 7) =>
    Object.fromEntries(Array.from({ length: count }, (_, index) => [`${index}`.padStart(55, 'g'), number]));

  it('keeps numbers that fit one value just as a store without parts does', async () => {
    const storage = createMemoryStorage();
    await openStore().write(storage, { cards: 3, flamingos: 1 });
    expect([...storage.values]).toEqual([[PROGRESS_KEY, '{"cards":3,"flamingos":1}']]);
  });

  it.each([67, 69, 134])('reads back %i long ids, no value over the limit', async (count) => {
    const storage = createMemoryStorage();
    await openStore().write(storage, buildCounts(count));
    expect(await openStore().read(storage)).toEqual(buildCounts(count));
    expect(Math.max(...[...storage.values.values()].map((value) => value.length))).toBeLessThanOrEqual(
      CLOUD_VALUE_LIMIT,
    );
  });

  it('leaves room in the first part for the number of parts', async () => {
    const storage = createMemoryStorage();
    const store = openStore();
    // As one value these are exactly at the limit, so nothing could be added to it.
    const full = { ...buildCounts(67), ['h'.repeat(70)]: 7 };
    expect(JSON.stringify(full)).toHaveLength(CLOUD_VALUE_LIMIT);
    await store.write(storage, full);
    await store.write(storage, { ...full, cards: 3 });
    expect(await openStore().read(storage)).toEqual({ ...full, cards: 3 });
    expect((storage.values.get(PROGRESS_KEY) ?? '').length).toBeLessThanOrEqual(CLOUD_VALUE_LIMIT);
  });

  it('joins the numbers of an id that two parts hold by the rule of the record', async () => {
    const storage = createMemoryStorage({ [PROGRESS_KEY]: '{"cards":1000,"_parts":2}', [SECOND_PART]: '{"cards":7}' });
    expect(await openStore().read(storage)).toEqual({ cards: 1000 });
    const store = createCountStore(PROGRESS_KEY, { maxParts: 2, join: (one, other) => one + other });
    expect(await store.read(storage)).toEqual({ cards: 1007 });
  });

  it('refuses more numbers than its parts hold and leaves the stored ones as they are', async () => {
    const storage = createMemoryStorage({ [PROGRESS_KEY]: '{"cards":3}' });
    const store = openStore();
    await store.read(storage);
    await expect(store.write(storage, buildCounts(140))).rejects.toThrow(PROGRESS_KEY);
    expect([...storage.values]).toEqual([[PROGRESS_KEY, '{"cards":3}']]);
  });

  it('changes a number in the part that holds it and takes it out of there', async () => {
    const storage = createMemoryStorage();
    const store = openStore();
    const counts = buildCounts(100);
    const lastId = Object.keys(counts).at(-1) ?? '';
    await store.write(storage, counts);
    const first = storage.values.get(PROGRESS_KEY);
    await store.write(storage, { ...counts, [lastId]: 3 });
    expect((await openStore().read(storage))[lastId]).toBe(3);
    const rest = Object.fromEntries(Object.entries(counts).filter(([id]) => id !== lastId));
    await store.write(storage, rest);
    expect(await openStore().read(storage)).toEqual(rest);
    expect(storage.values.get(PROGRESS_KEY)).toBe(first);
  });

  // A longer number takes more room than its part has left, so something in that part has to move to the other.
  it('loses no number when the app closes at any point of a save that makes one longer', async () => {
    const before = buildCounts(68);
    const [firstId = ''] = Object.keys(before);
    const next = { ...before, [firstId]: 1_073_741_823 };
    for (const allowed of [0, 1, 2, 3]) {
      const storage = createMemoryStorage();
      await openStore().write(storage, before);
      const closing = closeAfter(storage, allowed);
      const store = openStore();
      await store.read(closing);
      await store.write(closing, next).catch(() => undefined);
      const stored = await openStore().read(storage);
      expect(Object.keys(stored).sort()).toEqual(Object.keys(before).sort());
      expect([before[firstId], next[firstId]]).toContain(stored[firstId]);
      const reopened = openStore();
      await reopened.read(storage);
      await reopened.write(storage, next);
      expect(await openStore().read(storage)).toEqual(next);
    }
  });

  it('loses no number when one leaves a part for another that loses one of its own', async () => {
    const before = buildCounts(100);
    const ids = Object.keys(before);
    const [longer = '', gone = ''] = [ids[0], ids.at(-1)];
    const next = Object.fromEntries(
      Object.entries({ ...before, [longer]: 1_073_741_823, [ids[1] ?? '']: 3, [ids[2] ?? '']: 3 }).filter(
        ([id]) => id !== gone,
      ),
    );
    for (const allowed of [1, 2]) {
      const storage = createMemoryStorage();
      await openStore().write(storage, before);
      const closing = closeAfter(storage, allowed);
      const store = openStore();
      await store.read(closing);
      await store.write(closing, next).catch(() => undefined);
      const stored = Object.keys(await openStore().read(storage));
      expect(stored).toEqual(expect.arrayContaining(Object.keys(next)));
    }
  });

  it('finds the second part again after an app that knows only one value has saved', async () => {
    const storage = createMemoryStorage();
    const counts = buildCounts(100);
    await openStore().write(storage, counts);
    // That app takes every whole number in the value for a count and writes them all back.
    const seen = JSON.parse(storage.values.get(PROGRESS_KEY) ?? '') as Record<string, number>;
    await storage.setItem(PROGRESS_KEY, JSON.stringify({ ...seen, cards: 1 }));
    expect(await openStore().read(storage)).toEqual({ ...counts, cards: 1 });
  });

  it('empties both parts on a reset', async () => {
    const storage = createMemoryStorage();
    await openStore().write(storage, buildCounts(100));
    await openStore().write(storage, {});
    expect([storage.values.get(PROGRESS_KEY), storage.values.get(SECOND_PART)]).toEqual(['{}', '{}']);
  });

  it('stores again what a reset stopped halfway has already emptied', async () => {
    const storage = createMemoryStorage();
    const counts = buildCounts(100);
    await openStore().write(storage, counts);
    const closing = closeAfter(storage, 1);
    const store = openStore();
    await store.read(closing);
    await expect(store.write(closing, {})).rejects.toThrow('closed');
    closing.setItem = storage.setItem;
    await store.write(closing, counts);
    expect(await openStore().read(storage)).toEqual(counts);
  });

  it('sends a value again also when the storage has since answered with its older copy', async () => {
    const storage = createMemoryStorage({ [PROGRESS_KEY]: '{"cards":3}' });
    const slow: KeyValueStorage = {
      getItem: () => Promise.resolve('{"cards":3}'),
      setItem: async (key, value) => {
        await storage.setItem(key, value);
        throw new Error('no answer');
      },
    };
    const store = openStore();
    await store.read(slow);
    await expect(store.write(slow, { cards: 4 })).rejects.toThrow('no answer');
    await store.read(slow);
    slow.setItem = storage.setItem;
    await store.write(slow, { cards: 3 });
    expect(storage.values.get(PROGRESS_KEY)).toBe('{"cards":3}');
  });

  it('stores every mark after a reset that a read overtook', async () => {
    const storage = createMemoryStorage();
    const counts = buildCounts(100);
    const store = openStore();
    await store.write(storage, counts);
    let answer = () => {};
    const slow: KeyValueStorage = {
      getItem: storage.getItem,
      setItem: async (key, value) => {
        await new Promise<void>((resolve) => (answer = resolve));
        await storage.setItem(key, value);
      },
    };
    await store.read(slow);
    const reset = store.write(slow, {});
    await store.read(slow);
    slow.setItem = storage.setItem;
    answer();
    await reset;
    await store.write(slow, counts);
    expect(await openStore().read(storage)).toEqual(counts);
  });

  it.each([
    ['a number', { cards: 4 }],
    ['a reset', {}],
  ])('sends a value again when the save of %s got no answer, since it may have landed', async (_, unanswered) => {
    const storage = createMemoryStorage({ [PROGRESS_KEY]: '{"cards":3}' });
    let isSilent = true;
    const shaky: KeyValueStorage = {
      getItem: storage.getItem,
      setItem: async (key, value) => {
        await storage.setItem(key, value);
        if (isSilent) {
          throw new Error('no answer');
        }
      },
    };
    const store = openStore();
    await store.read(shaky);
    await expect(store.write(shaky, unanswered)).rejects.toThrow('no answer');
    isSilent = false;
    await store.write(shaky, { cards: 3 });
    expect(storage.values.get(PROGRESS_KEY)).toBe('{"cards":3}');
  });
});
