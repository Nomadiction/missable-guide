import { describe, expect, it } from 'vitest';

import { createMemoryStorage } from '../../test/memoryStorage';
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
