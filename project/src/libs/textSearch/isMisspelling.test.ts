import { describe, expect, it } from 'vitest';

import { isMisspelling } from './isMisspelling';

describe('isMisspelling', () => {
  it.each([
    ['a changed letter', 'гораж', 'гараж'],
    ['a missing letter', 'граж', 'гараж'],
    ['an extra letter', 'гаараж', 'гараж'],
    ['a swapped pair', 'гаржа', 'гараж'],
    ['two slips in a long word', 'хронелище', 'хранилище'],
  ])('forgives %s', (_, typed, word) => {
    expect(isMisspelling(typed, word)).toBe(true);
  });

  it('leaves short words alone, since one letter makes another word', () => {
    expect(isMisspelling('дом', 'дым')).toBe(false);
  });

  it('takes a number one digit away for another number', () => {
    expect(isMisspelling('10000', '15000')).toBe(false);
  });

  it('forgives one slip in a word of medium length, not two', () => {
    expect(isMisspelling('горож', 'гараж')).toBe(false);
  });
});
