import { expect, it } from 'vitest';

import { MIN_FIT_ROOM_PX } from './constants/markers';
import { limitFitPadding } from './limitFitPadding';

it('leaves the padding alone while the points have room between', () => {
  expect(limitFitPadding(800, 150, 200)).toEqual([150, 200]);
});

// Leaflet turns a padding taller than the map into the closest zoom, where none of the points is in sight.
it('shrinks both sides alike on a map lower than its controls, so the points still get a strip', () => {
  const [top, bottom] = limitFitPadding(360, 200, 200);
  expect(top).toBe(bottom);
  expect(360 - top - bottom).toBeCloseTo(MIN_FIT_ROOM_PX);
});

it('asks for no padding on a map without a size yet', () => {
  expect(limitFitPadding(0, 32, 32)).toEqual([0, 0]);
});
