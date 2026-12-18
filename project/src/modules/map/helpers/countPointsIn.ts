import type { Location, Region } from '../../../libs/bundle/bundleTypes';
import { findLocationPlace } from './findLocationPlace';

// Points inside a place or any place under it, so a county counts the points of its regions and districts.
export function countPointsIn(placeId: string, locations: Location[], regionsById: Map<string, Region>): number {
  return locations.filter((location) => {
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
  }).length;
}
