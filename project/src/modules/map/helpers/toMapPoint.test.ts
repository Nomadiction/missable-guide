import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { pickById } from '../../../test/pickById';
import { toMapPoint } from './toMapPoint';

const PIER_CARD = { ...pickById(MAIN_FILE.locations, 'pier-card'), x: -1200.5, y: 840 };
const NONE_DONE = new Set<string>();

describe('toMapPoint', () => {
  it('gives a point the icon and colour of its layer', () => {
    expect(toMapPoint(PIER_CARD, NONE_DONE)).toEqual({
      ...{ id: 'pier-card', x: -1200.5, y: 840 },
      ...{ icon: 'collectible', tone: 'violet', isDone: false },
    });
  });

  it('draws a point of a layer this build does not know as a gray map icon', () => {
    expect(toMapPoint({ ...PIER_CARD, layer: 'helipad' }, NONE_DONE)).toMatchObject({ icon: 'map', tone: 'gray' });
  });

  it('marks a point the player has been to', () => {
    expect(toMapPoint(PIER_CARD, new Set(['pier-card'])).isDone).toBe(true);
  });
});
