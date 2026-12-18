import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../test/fixtures/bundleFixture';
import type { Location } from './bundleTypes';
import { isPointOfCollection } from './isPointOfCollection';

const COLLECTIBLES = new Map(MAIN_FILE.collectibles.map((collectible) => [collectible.id, collectible]));

function findPoint(id: string): Location {
  const point = MAIN_FILE.locations.find((location) => location.id === id);
  if (!point) {
    throw new Error(`no point ${id} in the fixture`);
  }
  return point;
}

describe('isPointOfCollection', () => {
  it('counts a point of a set toward the set and its category', () => {
    expect(isPointOfCollection(findPoint('pier-card'), 'cards-red', COLLECTIBLES)).toBe(true);
    expect(isPointOfCollection(findPoint('pier-card'), 'cards', COLLECTIBLES)).toBe(true);
  });

  it('leaves out a point of another set or without a collection', () => {
    expect(isPointOfCollection(findPoint('pier-card'), 'cards-blue', COLLECTIBLES)).toBe(false);
    expect(isPointOfCollection(findPoint('dock-car'), 'cards', COLLECTIBLES)).toBe(false);
  });
});
