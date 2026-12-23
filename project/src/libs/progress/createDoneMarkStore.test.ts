import { describe, expect, it } from 'vitest';

import { createMemoryStorage } from '../../test/memoryStorage';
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
