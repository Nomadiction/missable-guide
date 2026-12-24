import { MAX_ZOOM } from './constants/tileGrid';
import { groupNearPoints } from './groupNearPoints';
import type { TileMapPoint } from './tileMapTypes';

// The first zoom, from the current one closer, at which a point stands under a marker of its own. Null when it does
// already, or is not on the map.
export function findSoloZoom(id: string, points: TileMapPoint[], currentZoom: number): number | null {
  const isSolo = (zoom: number) =>
    groupNearPoints(points, zoom).some((group) => group.points.length === 1 && group.points[0]?.id === id);
  if (!points.some((point) => point.id === id) || isSolo(currentZoom)) {
    return null;
  }
  let zoom = Math.floor(currentZoom) + 1;
  while (zoom < MAX_ZOOM && !isSolo(zoom)) {
    zoom += 1;
  }
  return Math.min(zoom, MAX_ZOOM);
}
