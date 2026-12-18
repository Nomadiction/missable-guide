import type { Location } from '../../../libs/bundle/bundleTypes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';
import type { TileMapPoint } from '../../../libs/tileMap/tileMapTypes';
import { LAYER_TONES } from '../constants/mapLayers';

// Points the map can draw: shown in the player's chapter and with coordinates. A closed point stays off the map,
// since its spot alone would give it away.
export function selectDrawnPoints(locations: Location[], settings: AppSettings): TileMapPoint[] {
  return locations.filter((location) => classifyFactVisibility(location, settings) === 'shown').flatMap(toMapPoint);
}

function toMapPoint(location: Location): TileMapPoint[] {
  if (location.x === undefined || location.y === undefined) {
    return [];
  }
  return [{ id: location.id, x: location.x, y: location.y, tone: LAYER_TONES[location.layer] ?? 'gray' }];
}
