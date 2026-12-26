import { describe, expect, it } from 'vitest';

import { joinIdChanges } from './joinIdChanges';

describe('joinIdChanges', () => {
  it('keeps what both devices added', () => {
    expect(joinIdChanges(['a'], ['a', 'phone'], ['a', 'desktop'])).toEqual(['a', 'desktop', 'phone']);
  });

  it('removes what either device removed', () => {
    expect(joinIdChanges(['a', 'b', 'c'], ['a', 'c'], ['b', 'c'])).toEqual(['c']);
  });

  it('adds an id marked on both devices once', () => {
    expect(joinIdChanges([], ['a'], ['a'])).toEqual(['a']);
  });
});
