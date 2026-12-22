import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../../../test/fixtures/settingsFixture';
import { pickById } from '../../../test/pickById';
import { selectDrawnPoints } from './selectDrawnPoints';

const PIER_CARD = pickById(MAIN_FILE.locations, 'pier-card');

describe('selectDrawnPoints', () => {
  it('draws a shown point with a spot with the icon and colour of its layer', () => {
    expect(selectDrawnPoints([PIER_CARD], CHAPTER_TWO)).toEqual([
      { id: 'pier-card', x: -1200.5, y: 840, icon: 'collectible', tone: 'violet' },
    ]);
  });

  it('leaves out a point without a spot and a point of a later chapter', () => {
    const later = { ...PIER_CARD, id: 'later', spoiler: 2, chapter_min: 3 } as const;
    expect(selectDrawnPoints([pickById(MAIN_FILE.locations, 'dock-car'), later], CHAPTER_TWO)).toEqual([]);
  });

  it('draws a point of a layer this build does not know as a gray map icon', () => {
    expect(selectDrawnPoints([{ ...PIER_CARD, layer: 'helipad' }], CHAPTER_TWO)[0]).toMatchObject({
      icon: 'map',
      tone: 'gray',
    });
  });
});
