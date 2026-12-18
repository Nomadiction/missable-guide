import { describe, expect, it } from 'vitest';

import { sortPatchesNewestFirst } from './sortPatchesNewestFirst';

const patch = (id: string, released_at: string) => ({ id, name: id, released_at, notes_url: null });

describe('sortPatchesNewestFirst', () => {
  it('puts the newest day first and orders one day by id, descending', () => {
    const sorted = sortPatchesNewestFirst([
      patch('a', '2026-11-30'),
      patch('b', '2026-12-08'),
      patch('c', '2026-12-08'),
    ]);
    expect(sorted.map((one) => one.id)).toEqual(['c', 'b', 'a']);
  });
});
