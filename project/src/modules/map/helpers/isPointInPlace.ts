import type { Location, Region } from '../../../libs/bundle/bundleTypes';
import { STATE_PLACE } from '../constants/mapPlaces';
import { findLocationPlace } from './findLocationPlace';

// A point lies in a place when the place is its own or any parent above it; the state holds every point.
export function isPointInPlace(placeId: string, location: Location, regionsById: Map<string, Region>): boolean {
  if (placeId === STATE_PLACE) {
    return true;
  }
  // The visited set stops a loop of parents that a broken bundle could carry.
  const visited = new Set<string>();
  let current: string | undefined = findLocationPlace(location);
  while (current !== undefined && !visited.has(current)) {
    if (current === placeId) {
      return true;
    }
    visited.add(current);
    current = regionsById.get(current)?.parent;
  }
  return false;
}
