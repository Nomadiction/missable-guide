import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { pickById } from '../../../test/pickById';
import { STATE_PLACE } from '../constants/mapPlaces';
import { isPointInPlace } from './isPointInPlace';

const REGIONS_BY_ID = new Map(MAIN_FILE.regions.map((region) => [region.id, region]));
const PIER_CARD = pickById(MAIN_FILE.locations, 'pier-card');

describe('isPointInPlace', () => {
  it('finds a point of a district in the district, its region, its county and the state', () => {
    for (const place of ['old-town', 'harbor', 'east', STATE_PLACE]) {
      expect(isPointInPlace(place, PIER_CARD, REGIONS_BY_ID)).toBe(true);
    }
  });

  it('keeps a point out of a county it does not lie in', () => {
    expect(isPointInPlace('west', PIER_CARD, REGIONS_BY_ID)).toBe(false);
  });
});
