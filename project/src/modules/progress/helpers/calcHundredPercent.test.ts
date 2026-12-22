import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { pickById } from '../../../test/pickById';
import { calcHundredPercent } from './calcHundredPercent';
import type { HundredRow } from './selectHundredRows';

const buildRow = (have: number, target: number): HundredRow => ({
  category: pickById(MAIN_FILE.collectibles, 'flamingos'),
  unit: 'items',
  have,
  target,
});

describe('calcHundredPercent', () => {
  it('weighs every row the same, whatever its target', () => {
    expect(calcHundredPercent([buildRow(15, 15), buildRow(0, 200)])).toBe(50);
  });

  it('keeps a whole percent that a sum of fractions misses by a hair', () => {
    expect(calcHundredPercent([buildRow(29, 100)])).toBe(29);
  });

  it('shows the first mark as 1 and keeps 100 for the last one', () => {
    expect(calcHundredPercent([buildRow(0, 15), buildRow(0, 200)])).toBe(0);
    expect(calcHundredPercent([buildRow(0, 15), buildRow(1, 200)])).toBe(1);
    expect(calcHundredPercent([buildRow(15, 15), buildRow(199, 200)])).toBe(99);
    expect(calcHundredPercent([buildRow(15, 15), buildRow(200, 200)])).toBe(100);
  });
});
