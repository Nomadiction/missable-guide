import { describe, expect, it } from 'vitest';

import { MAX_NATIVE_ZOOM } from './constants/tileGrid';
import { groupNearPoints } from './groupNearPoints';
import { partSharedSpots } from './partSharedSpots';
import type { TileMapPoint } from './tileMapTypes';

function buildPoint(id: string, x: number, y: number): TileMapPoint {
  return { id, x, y, icon: 'map', tone: 'gray', isDone: false };
}

describe('partSharedSpots', () => {
  it.each([2, 3, 5])('gives each of %i points of one spot a marker of its own where the tiles end', (count) => {
    const points = Array.from({ length: count }, (_, index) => buildPoint(String(index), -500, 700));
    const parted = partSharedSpots(points);
    expect(parted.map(({ id }) => id)).toEqual(points.map(({ id }) => id));
    expect(groupNearPoints(parted, MAX_NATIVE_ZOOM)).toHaveLength(count);
  });

  it('keeps the parted points around their spot, a few steps from it', () => {
    const parted = partSharedSpots([buildPoint('house', 100, 200), buildPoint('stash', 100, 200)]);
    expect(parted.reduce((total, { x }) => total + x, 0) / 2).toBeCloseTo(100);
    for (const { x, y } of parted) {
      expect(Math.hypot(x - 100, y - 200)).toBeLessThan(20);
    }
  });

  it('leaves a point that stands alone where it is', () => {
    const points = [buildPoint('a', 0, 0), buildPoint('b', 0, 1)];
    expect(partSharedSpots(points)).toEqual(points);
  });
});
