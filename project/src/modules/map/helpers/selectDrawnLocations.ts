import type { Location } from '../../../libs/bundle/bundleTypes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { keepShown } from '../../../libs/spoilers/keepShown';

export interface DrawnLocation extends Location {
  x: number;
  y: number;
}

// Points the map can draw: shown in the player's chapter and with coordinates. A closed point stays off the map,
// since its spot alone would give it away.
export function selectDrawnLocations(locations: Location[], settings: AppSettings): DrawnLocation[] {
  return keepShown(locations, settings).filter(hasCoordinates);
}

function hasCoordinates(location: Location): location is DrawnLocation {
  return location.x !== undefined && location.y !== undefined;
}
