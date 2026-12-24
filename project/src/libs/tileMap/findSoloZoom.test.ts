import { describe, expect, it } from 'vitest';

import { MAX_ZOOM } from './constants/tileGrid';
import { findSoloZoom } from './findSoloZoom';
import { groupNearPoints } from './groupNearPoints';
import type { TileMapPoint } from './tileMapTypes';

const place = (id: string, x: number): TileMapPoint => ({ id, x, y: 0, icon: 'map', tone: 'gray', isDone: false });

describe('findSoloZoom', () => {
  it('comes as close as it takes to part the point from its neighbours, and no closer', () => {
    const points = [place('one', 0), place('other', 300)];
    const zoom = findSoloZoom('one', points, 0) ?? NaN;
    expect(groupNearPoints(points, zoom)).toHaveLength(2);
    expect(groupNearPoints(points, zoom - 1)).toHaveLength(1);
  });

  it('leaves the zoom alone for a point that already stands apart or is not drawn', () => {
    expect(findSoloZoom('one', [place('one', 0), place('far', 9000)], 0)).toBeNull();
    expect(findSoloZoom('none', [place('one', 0)], 0)).toBeNull();
  });

  it('stops at the closest zoom for points nothing parts', () => {
    expect(findSoloZoom('one', [place('one', 0), place('same', 0)], 0)).toBe(MAX_ZOOM);
  });
});
