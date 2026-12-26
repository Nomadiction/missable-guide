import { describe, expect, it } from 'vitest';

import { joinCount } from './joinCount';

describe('joinCount', () => {
  it.each([
    ['a rise here over an older number', 5, 6, 5, 6],
    ['the larger of two rises', 5, 6, 8, 8],
    ['a step back here off the other rise', 5, 4, 8, 7],
    ['never less than nothing', 5, 0, 3, 0],
  ])('gives %s', (_, base, own, other, joined) => {
    expect(joinCount(base, own, other)).toBe(joined);
  });
});
