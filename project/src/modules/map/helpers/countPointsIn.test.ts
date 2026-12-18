import { describe, expect, it } from 'vitest';

import type { Region } from '../../../libs/bundle/bundleTypes';
import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { pickById } from '../../../test/pickById';
import { countPointsIn } from './countPointsIn';

const regionsById = new Map(MAIN_FILE.regions.map((region) => [region.id, region]));

describe('countPointsIn', () => {
  it('counts the points of a place and of every place under it', () => {
    expect(countPointsIn('old-town', MAIN_FILE.locations, regionsById)).toBe(2);
    expect(countPointsIn('harbor', MAIN_FILE.locations, regionsById)).toBe(4);
    expect(countPointsIn('east', MAIN_FILE.locations, regionsById)).toBe(4);
    expect(countPointsIn('west', MAIN_FILE.locations, regionsById)).toBe(1);
  });

  it('stops on a loop of parents instead of hanging', () => {
    const looped = new Map<string, Region>([
      ['harbor', { ...pickById(MAIN_FILE.regions, 'harbor'), parent: 'old-town' }],
      ['old-town', { ...pickById(MAIN_FILE.regions, 'old-town'), parent: 'harbor' }],
    ]);
    expect(countPointsIn('east', MAIN_FILE.locations, looped)).toBe(0);
  });
});
