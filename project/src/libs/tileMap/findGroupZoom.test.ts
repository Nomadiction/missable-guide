import { describe, expect, it } from 'vitest';

import { findGroupZoom } from './findGroupZoom';
import type { TileMapPoint } from './tileMapTypes';

function buildPoint(id: string, x: number): TileMapPoint {
  return { id, x, y: 0, icon: 'map', tone: 'gray', isDone: false };
}

describe('findGroupZoom', () => {
  it('comes just close enough for every point to have its own marker', () => {
    // 300 metres apart: 18.75 pixels at level 1, 37.5 at level 2.
    expect(findGroupZoom([buildPoint('a', 0), buildPoint('b', 300)], -0.5, 6)).toBe(2);
  });

  it('stops at the zoom that still shows all the points when two of them sit closer', () => {
    expect(findGroupZoom([buildPoint('a', 0), buildPoint('b', 20), buildPoint('c', 900)], 0, 3.25)).toBe(3.25);
  });

  it('always comes closer, even when the points already fill the view', () => {
    expect(findGroupZoom([buildPoint('a', 0), buildPoint('b', 900)], 0.25, 0)).toBe(1);
  });

  it('gives no zoom for points the closest level keeps in one spot', () => {
    expect(findGroupZoom([buildPoint('a', 0), buildPoint('b', 0)], 0, 6)).toBeNull();
  });
});
