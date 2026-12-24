import type { TileMapSpot } from '../../../libs/tileMap/tileMapTypes';
import { measureDistance } from './measureDistance';

// Metres of a way through the spots in their order.
export function measureRoute(route: readonly TileMapSpot[]): number {
  return route.slice(1).reduce((sum, spot, index) => sum + measureDistance(route[index] ?? spot, spot), 0);
}
