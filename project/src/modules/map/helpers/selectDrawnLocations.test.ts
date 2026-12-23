import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../../../test/fixtures/settingsFixture';
import { pickById } from '../../../test/pickById';
import { selectDrawnLocations } from './selectDrawnLocations';

const PIER_CARD = pickById(MAIN_FILE.locations, 'pier-card');

describe('selectDrawnLocations', () => {
  it('leaves out a point without a spot and a point of a later chapter', () => {
    const later = { ...PIER_CARD, id: 'later', spoiler: 2, chapter_min: 3 } as const;
    const noSpot = pickById(MAIN_FILE.locations, 'dock-car');
    expect(selectDrawnLocations([PIER_CARD, noSpot, later], CHAPTER_TWO)).toEqual([PIER_CARD]);
  });
});
