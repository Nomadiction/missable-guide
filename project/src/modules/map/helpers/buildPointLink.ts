import type { Location } from '../../../libs/bundle/bundleTypes';
import { buildPath } from '../../../libs/routing/buildPath';
import { SEARCH_PARAMS } from '../../../libs/routing/constants/routes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';
import { findLocationPlace } from './findLocationPlace';

export interface PointLink {
  path: string;
  // The map draws the point itself. Without its coordinates the link opens the place around it.
  isExact: boolean;
}

// Where a point is on the map, or nothing while a spoiler hides it. A drawn point opens with its card.
export function buildPointLink(location: Location, settings: AppSettings): PointLink | undefined {
  if (classifyFactVisibility(location, settings) !== 'shown') {
    return undefined;
  }
  const isExact = location.x !== undefined;
  const params = { placeId: findLocationPlace(location) };
  return { path: buildPath('mapPlace', params, isExact ? { [SEARCH_PARAMS.point]: location.id } : {}), isExact };
}
