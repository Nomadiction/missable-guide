import { MAX_ZOOM } from './constants/tileGrid';
import { groupNearPoints } from './groupNearPoints';
import type { TileMapPoint } from './tileMapTypes';

// Zoom a tap on a group moves to: the first whole step where every point has its own marker, but no closer than the
// zoom that still shows them all. It is always at least the next whole step, so a tap never does nothing. Null when even the closest zoom keeps the points in one spot.
export function findGroupZoom(points: TileMapPoint[], currentZoom: number, fitZoom: number): number | null {
  if (groupNearPoints(points, MAX_ZOOM).length === 1) {
    return null;
  }
  const nextZoom = Math.min(Math.floor(currentZoom) + 1, MAX_ZOOM);
  let splitZoom = nextZoom;
  while (splitZoom < MAX_ZOOM && groupNearPoints(points, splitZoom).length < points.length) {
    splitZoom += 1;
  }
  return Math.max(nextZoom, Math.min(splitZoom, fitZoom));
}
