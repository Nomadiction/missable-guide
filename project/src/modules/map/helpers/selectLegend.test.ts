import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { pickById } from '../../../test/pickById';
import { selectLegend } from './selectLegend';

const PIER_CARD = pickById(MAIN_FILE.locations, 'pier-card');
const nameLayer = (layer: string) => `name of ${layer}`;

describe('selectLegend', () => {
  it('gives one line per layer, once however many points it has', () => {
    expect(selectLegend([PIER_CARD, { ...PIER_CARD, id: 'second-card' }], nameLayer)).toEqual([
      { icon: 'collectible', tone: 'violet', label: 'name of collectible' },
    ]);
  });

  it('keeps layers of one colour on their own lines, told apart by icon', () => {
    const landmark = { ...PIER_CARD, id: 'tower', layer: 'landmark' };
    const stash = { ...PIER_CARD, id: 'box', layer: 'stash' };
    expect(selectLegend([landmark, stash], nameLayer)).toEqual([
      { icon: 'landmark', tone: 'gray', label: 'name of landmark' },
      { icon: 'stash', tone: 'gray', label: 'name of stash' },
    ]);
  });
});
