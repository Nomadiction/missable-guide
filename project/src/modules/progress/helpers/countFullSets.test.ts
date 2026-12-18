import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { countFullSets } from './countFullSets';

const sets = MAIN_FILE.collectibles.filter((record) => record.parent === 'cards');

describe('countFullSets', () => {
  it('counts a set only when every item of it is marked', () => {
    expect(countFullSets(sets, { 'cards-red': 24, 'cards-blue': 23 })).toBe(1);
    expect(countFullSets(sets, { 'cards-red': 24, 'cards-blue': 24 })).toBe(2);
    expect(countFullSets(sets, {})).toBe(0);
  });
});
