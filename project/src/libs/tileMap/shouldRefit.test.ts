import L from 'leaflet';
import { describe, expect, it } from 'vitest';

import { shouldRefit } from './shouldRefit';

const VIEW = L.latLngBounds([0, 0], [100, 100]);

const NEAR = L.latLng(10, 10);
const FAR = L.latLng(150, 10);

describe('shouldRefit', () => {
  it('keeps the view when points are only taken away, those beyond its edge or the last one included', () => {
    expect(shouldRefit(VIEW, [NEAR, FAR], [])).toBe(false);
    expect(shouldRefit(VIEW, [], [])).toBe(false);
  });

  it('keeps the view when the new points are in sight', () => {
    expect(shouldRefit(VIEW, [NEAR, FAR], [NEAR])).toBe(false);
  });

  it('frames the points again when a new one lies beyond the edge or none is in sight', () => {
    expect(shouldRefit(VIEW, [NEAR, FAR], [FAR])).toBe(true);
    expect(shouldRefit(VIEW, [FAR], [])).toBe(true);
  });
});
