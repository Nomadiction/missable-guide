import { measureDistance } from './measureDistance';
import type { DrawnLocation } from '../../../libs/spoilers/selectDrawnLocations';

export interface RouteStop {
  // Where the point stands on the route, from 1.
  position: number;
  total: number;
  // The next point not ticked yet, round the end of the route too, since a player may start in the middle.
  next: { location: DrawnLocation; distanceM: number } | null;
}

// Where a player at this point is on the route, or null for a point off it.
export function findNextStop(
  route: DrawnLocation[],
  currentId: string,
  doneIds: ReadonlySet<string>,
): RouteStop | null {
  const index = route.findIndex(({ id }) => id === currentId);
  const current = route[index];
  if (!current) {
    return null;
  }
  const ahead = [...route.slice(index + 1), ...route.slice(0, index)];
  const location = ahead.find(({ id }) => !doneIds.has(id));
  return {
    position: index + 1,
    total: route.length,
    next: location ? { location, distanceM: measureDistance(current, location) } : null,
  };
}
