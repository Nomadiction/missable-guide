import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { pickById } from '../../../test/pickById';
import { findNearestPoints } from './findNearestPoints';
import type { DrawnLocation } from '../../../libs/spoilers/selectDrawnLocations';

const PIER_CARD = pickById(MAIN_FILE.locations, 'pier-card');

function placeAt(id: string, x: number, y = 0): DrawnLocation {
  return { ...PIER_CARD, id, x, y };
}

describe('findNearestPoints', () => {
  it('gives the three closest points in order, without the point itself', () => {
    const from = placeAt('from', 0);
    const drawn = [placeAt('far', 900), from, placeAt('near', 100), placeAt('diagonal', 300, 400), placeAt('mid', 200)];
    expect(findNearestPoints(from, drawn).map(({ location, distanceM }) => [location.id, distanceM])).toEqual([
      ['near', 100],
      ['mid', 200],
      ['diagonal', 500],
    ]);
  });

  it('leaves out a point farther than two kilometres', () => {
    const drawn = [placeAt('edge', 2000), placeAt('beyond', 2001)];
    expect(findNearestPoints(placeAt('from', 0), drawn).map(({ location }) => location.id)).toEqual(['edge']);
  });
});
