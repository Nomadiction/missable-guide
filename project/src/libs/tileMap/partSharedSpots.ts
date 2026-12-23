import { SHARED_SPOT_GAP_M } from './constants/markers';
import type { TileMapPoint } from './tileMapTypes';

// Points recorded at one spot, such as a house, the stash in it and the meditation beside it, would share a marker at
// every zoom. They are stood on a small ring around the spot instead, so coming closer parts them as it does any group.
export function partSharedSpots(points: TileMapPoint[]): TileMapPoint[] {
  return points.map((point) => {
    const sharing = points.filter(({ x, y }) => x === point.x && y === point.y);
    return sharing.length > 1 ? placeOnRing(point, sharing.indexOf(point), sharing.length) : point;
  });
}

// The first point stands west of the spot, so a pair lies side by side.
function placeOnRing(point: TileMapPoint, index: number, count: number): TileMapPoint {
  const radius = SHARED_SPOT_GAP_M / 2 / Math.sin(Math.PI / count);
  const angle = Math.PI - (2 * Math.PI * index) / count;
  return { ...point, x: point.x + radius * Math.cos(angle), y: point.y + radius * Math.sin(angle) };
}
