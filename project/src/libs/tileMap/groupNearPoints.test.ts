import { describe, expect, it } from 'vitest';

import { groupNearPoints } from './groupNearPoints';
import type { TileMapPoint } from './tileMapTypes';

// At level 0 a pixel is 32 game metres, so the 34 pixel gap under which markers join is 1088 metres.
const TOUCH_METRES = 1088;

function buildPoint(id: string, x: number, y = 0): TileMapPoint {
  return { id, x, y, icon: 'map', tone: 'gray', isDone: false };
}

function listIds(points: TileMapPoint[], zoom: number): string[][] {
  return groupNearPoints(points, zoom).map((group) => group.points.map(({ id }) => id));
}

describe('groupNearPoints', () => {
  it('keeps points apart when their markers only just fit side by side', () => {
    expect(listIds([buildPoint('a', 0), buildPoint('b', TOUCH_METRES)], 0)).toEqual([['a'], ['b']]);
  });

  it('joins points whose markers would touch and stands the group in their middle', () => {
    const [group, ...others] = groupNearPoints([buildPoint('a', 0, 100), buildPoint('b', 1000, 300)], 0);
    expect(others).toEqual([]);
    expect(group).toMatchObject({ x: 500, y: 200, points: [{ id: 'a' }, { id: 'b' }] });
  });

  it('parts the same points a level closer, where a pixel is half as many metres', () => {
    const points = [buildPoint('a', 0), buildPoint('b', TOUCH_METRES - 1)];
    expect(listIds(points, 0)).toEqual([['a', 'b']]);
    expect(listIds(points, 1)).toEqual([['a'], ['b']]);
  });

  it('joins the nearest points first, whatever order they come in', () => {
    const nearRight = [buildPoint('left', 0), buildPoint('middle', 1000), buildPoint('right', 1500)];
    expect(listIds(nearRight, 0)).toEqual([['left'], ['middle', 'right']]);
    const nearLeft = [buildPoint('left', 0), buildPoint('middle', 500), buildPoint('right', 1500)];
    expect(listIds(nearLeft, 0)).toEqual([['left', 'middle'], ['right']]);
  });

  it('keeps joining until every two markers stand apart', () => {
    const points = [0, 900, 1800, 2700, 3600].map((x) => buildPoint(String(x), x));
    const groups = groupNearPoints(points, 0);
    groups.forEach((first, index) => {
      groups.slice(index + 1).forEach((second) => {
        expect(Math.hypot(first.x - second.x, first.y - second.y)).toBeGreaterThanOrEqual(TOUCH_METRES);
      });
    });
    expect(groups.flatMap((group) => group.points)).toHaveLength(points.length);
  });

  it('gives no groups for no points', () => {
    expect(groupNearPoints([], 0)).toEqual([]);
  });
});
