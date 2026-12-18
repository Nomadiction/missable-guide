import L from 'leaflet';
import { describe, expect, it } from 'vitest';

import { shouldRefit } from './shouldRefit';

const VIEW = L.latLngBounds([0, 0], [100, 100]);

describe('shouldRefit', () => {
  it('keeps the view when the points left are all in sight, none at all included', () => {
    expect(shouldRefit(VIEW, [L.latLng(10, 10), L.latLng(90, 90)])).toBe(false);
    expect(shouldRefit(VIEW, [])).toBe(false);
  });

  it('frames the view again when a point lies beyond its edge', () => {
    expect(shouldRefit(VIEW, [L.latLng(10, 10), L.latLng(150, 10)])).toBe(true);
  });
});
