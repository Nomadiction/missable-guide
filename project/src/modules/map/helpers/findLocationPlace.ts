import type { Location } from '../../../libs/bundle/bundleTypes';

// The smallest place a point is known in: its district when the data names one, its region otherwise.
export function findLocationPlace(location: Location): string {
  return location.district ?? location.region;
}
