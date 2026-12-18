import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { pickById } from '../../../test/pickById';
import { selectLegend } from './selectLegend';

const PIER_CARD = pickById(MAIN_FILE.locations, 'pier-card');
const nameLayer = (layer: string) => `name of ${layer}`;

describe('selectLegend', () => {
  it('gives one line per colour, once however many points share it', () => {
    expect(selectLegend([PIER_CARD, { ...PIER_CARD, id: 'second-card' }], nameLayer)).toEqual([
      { tone: 'violet', label: 'name of collectible' },
    ]);
  });

  it('joins the layers of one colour on one line', () => {
    const landmark = { ...PIER_CARD, id: 'tower', layer: 'landmark' };
    const stash = { ...PIER_CARD, id: 'box', layer: 'stash' };
    expect(selectLegend([landmark, stash], nameLayer)).toEqual([
      { tone: 'gray', label: 'name of landmark, name of stash' },
    ]);
  });
});
