import type { TileMapSpot } from '../../../libs/tileMap/tileMapTypes';

// Metres between two spots of the map, in a straight line.
export function measureDistance(from: TileMapSpot, to: TileMapSpot): number {
  return Math.hypot(to.x - from.x, to.y - from.y);
}
