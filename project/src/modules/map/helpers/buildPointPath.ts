import type { Location } from '../../../libs/bundle/bundleTypes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { buildPointLink } from './buildPointLink';

// The address of the card of a point on the map, or nothing for a point the map does not draw.
export function buildPointPath(location: Location, settings: AppSettings): string | undefined {
  const link = buildPointLink(location, settings);
  return link?.isExact ? link.path : undefined;
}
