import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { pickById } from '../../../test/pickById';
import { sumCollected } from './sumCollected';

const byId = (id: string) => pickById(MAIN_FILE.collectibles, id);

describe('sumCollected', () => {
  it('sums the sets of a category and ignores a stale count on the category itself', () => {
    const sets = [byId('cards-red'), byId('cards-blue')];
    expect(sumCollected(byId('cards'), sets, { cards: 40, 'cards-red': 3, 'cards-blue': 5 })).toBe(8);
  });

  it('counts a category without sets on its own', () => {
    expect(sumCollected(byId('flamingos'), [], { flamingos: 12 })).toBe(12);
    expect(sumCollected(byId('flamingos'), [], {})).toBe(0);
  });
});
