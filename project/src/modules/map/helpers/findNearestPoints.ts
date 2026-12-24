import type { DrawnLocation } from '../../../libs/spoilers/selectDrawnLocations';
import { measureDistance } from './measureDistance';

export interface NearPoint {
  location: DrawnLocation;
  distanceM: number;
}

const MAX_NEAR_POINTS = 3;
// Farther than this, about a minute and a half by car, a point is no longer on the way.
const NEAR_LIMIT_M = 2000;

// Drawn points around one of them, the closest first, in a straight line.
export function findNearestPoints(from: DrawnLocation, drawn: DrawnLocation[]): NearPoint[] {
  return drawn
    .filter((location) => location.id !== from.id)
    .map((location) => ({ location, distanceM: measureDistance(from, location) }))
    .filter(({ distanceM }) => distanceM <= NEAR_LIMIT_M)
    .sort((one, other) => one.distanceM - other.distanceM)
    .slice(0, MAX_NEAR_POINTS);
}
