import { describe, expect, it } from 'vitest';

import type { CollectedCounts } from '../../../libs/progress/progressTypes';
import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../../../test/fixtures/settingsFixture';
import { selectHundredRows } from './selectHundredRows';
import { selectProgressCollections } from './selectProgressCollections';

const { categories } = selectProgressCollections(MAIN_FILE, { ...CHAPTER_TWO, chapter: 3, spoilerMode: 'all' });
const listRows = (counts: CollectedCounts) =>
  selectHundredRows(categories, counts).map(({ category, unit, have, target }) => [category.id, unit, have, target]);

describe('selectHundredRows', () => {
  it('lists a collection asked for in items or in full sets, and leaves out one the checklist does not ask for', () => {
    expect(categories.map(({ category }) => category.id)).toContain('murals');
    expect(listRows({ 'cards-red': 24, 'cards-blue': 23, flamingos: 40, murals: 5 })).toEqual([
      ['cards', 'sets', 1, 2],
      ['flamingos', 'items', 40, 100],
    ]);
  });

  it('stops at the target when more is collected than the checklist asks for', () => {
    expect(listRows({ 'cards-red': 24, 'cards-blue': 24, 'cards-gold': 4, flamingos: 120 })).toEqual([
      ['cards', 'sets', 2, 2],
      ['flamingos', 'items', 100, 100],
    ]);
  });
});
