import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../../../test/fixtures/settingsFixture';
import { buildMapIndex, findOnMap } from './findOnMap';

const findIds = (query: string, points = MAIN_FILE.locations) => {
  const { results } = findOnMap(query, buildMapIndex(MAIN_FILE, points, CHAPTER_TWO));
  return { places: results.places.map(({ id }) => id), points: results.points.map(({ id }) => id) };
};

describe('findOnMap', () => {
  it('finds places of every level and points by name', () => {
    expect(findIds('county').places).toEqual(['east', 'west']);
    expect(findIds('байк').points).toEqual(['club-bike-spot']);
  });

  it('lists no near misses after a full answer', () => {
    const twins = MAIN_FILE.locations.filter(({ id }) => id === 'club-bike-spot' || id === 'dock-car');
    const titled = twins.map((location, index) => ({ ...location, title: index ? 'Старый гараж' : 'Новый гараж' }));
    expect(findIds('новый гараж', titled).points).toEqual([titled[0]?.id]);
  });

  it('puts a point of the typed name before one whose hint only mentions it', () => {
    const [first, second] = MAIN_FILE.locations.filter(({ id }) => id === 'club-bike-spot' || id === 'dock-car');
    if (!first || !second) {
      throw new Error('The fixture has lost its two points.');
    }
    const near = { ...first, title: 'Гараж', landmark_hint: 'Клуб Лотос рядом.' };
    const named = { ...second, title: 'Клуб Лотос', landmark_hint: 'Длинный зелёный дом с балконом у воды.' };
    expect(findIds('клуб лотос', [near, named]).points).toEqual([named.id, near.id]);
  });

  it('never finds what the chapter keeps closed', () => {
    expect(findIds('isle').places).toEqual([]);
    expect(findIds('машина').points).not.toContain('late-car');
  });

  it('finds a point by its set and by the collection over that set, unless the chapter keeps them closed', () => {
    expect(findIds('красный').points).toEqual(['pier-card']);
    const inMurals = MAIN_FILE.locations.map((location) => ({ ...location, collectible: 'murals' }));
    expect(findIds('фрески', inMurals).points).toEqual([]);
    const inBlue = MAIN_FILE.locations
      .filter(({ id }) => id === 'dock-car')
      .map((location) => ({ ...location, collectible: 'cards-blue' }));
    expect(findIds('карты', inBlue).points).toEqual(['dock-car']);
  });

  it('looks only among the points it is given, so the filters of the map still hold', () => {
    expect(findIds('байк', []).points).toEqual([]);
  });
});
