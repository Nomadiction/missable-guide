import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { pickById } from '../../../test/pickById';
import { ALL_LAYERS } from '../constants/mapLayers';
import { STATE_PLACE } from '../constants/mapPlaces';
import { selectMapPoints, type MapPointFilters } from './selectMapPoints';

// The whole state in chapter 2, with no filter on.
const NO_FILTERS: MapPointFilters = {
  placeId: STATE_PLACE,
  layer: ALL_LAYERS,
  collection: undefined,
  onlyTakeable: false,
  linkedPointId: null,
  chapter: 2,
};

const selectPointIds = (filters: Partial<MapPointFilters>) =>
  selectMapPoints(MAIN_FILE, { ...NO_FILTERS, ...filters }).points.map((location) => location.id);

describe('selectMapPoints', () => {
  it('keeps the points of the chosen layer', () => {
    expect(selectPointIds({ layer: 'vehicle' })).toEqual(['dock-car', 'club-bike-spot', 'late-car']);
  });

  it('keeps the points of a collection and of its sets', () => {
    expect(selectPointIds({ collection: pickById(MAIN_FILE.collectibles, 'cards') })).toEqual(['pier-card']);
  });

  it('hides a vehicle the player can no longer take only when asked to', () => {
    expect(selectPointIds({ chapter: 3 })).toContain('club-bike-spot');
    expect(selectPointIds({ chapter: 3, onlyTakeable: true })).not.toContain('club-bike-spot');
  });

  it('offers the vehicle filter only where it would hide a point of the place', () => {
    const canHide = (filters: Partial<MapPointFilters>) =>
      selectMapPoints(MAIN_FILE, { ...NO_FILTERS, ...filters }).canHideVehicles;
    expect(canHide({ chapter: 2 })).toBe(false);
    expect(canHide({ chapter: 3 })).toBe(true);
    expect(canHide({ chapter: 3, placeId: 'west' })).toBe(true);
    expect(canHide({ chapter: 3, placeId: 'east' })).toBe(false);
  });
});
