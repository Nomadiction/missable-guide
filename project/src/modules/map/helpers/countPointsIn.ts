import type { Location, Region } from '../../../libs/bundle/bundleTypes';
import { isPointInPlace } from './isPointInPlace';

// Points inside a place or any place under it, so a county counts the points of its regions and districts.
export function countPointsIn(placeId: string, locations: Location[], regionsById: Map<string, Region>): number {
  return locations.filter((location) => isPointInPlace(placeId, location, regionsById)).length;
}
