import type { Collectible, Location, MainFile } from '../../../libs/bundle/bundleTypes';
import { isPointOfCollection } from '../../../libs/bundle/isPointOfCollection';
import type { PlayerChapter } from '../../../libs/settings/settingsTypes';
import { ALL_LAYERS } from '../constants/mapLayers';
import { STATE_PLACE } from '../constants/mapPlaces';
import { countPointsIn } from './countPointsIn';
import { isVehicleTakeable } from './isVehicleTakeable';

export interface MapPointFilters {
  placeId: string;
  // A layer name, or ALL_LAYERS.
  layer: string;
  collection: Collectible | undefined;
  onlyTakeable: boolean;
  chapter: PlayerChapter;
}

export interface MapPoints {
  points: Location[];
  // True when the vehicle filter would hide a point of this place, so the checkbox is worth offering.
  canHideVehicles: boolean;
}

// The points the scheme counts under the layer, collection and vehicle filters of the address.
export function selectMapPoints(data: MainFile, filters: MapPointFilters): MapPoints {
  const collectiblesById = new Map(data.collectibles.map((record) => [record.id, record]));
  const vehiclesById = new Map(data.vehicles.map((vehicle) => [vehicle.id, vehicle]));
  const chaptersById = new Map(data.chapters.map((chapter) => [chapter.id, chapter]));
  const regionsById = new Map(data.regions.map((region) => [region.id, region]));
  const { placeId, layer, collection, onlyTakeable, chapter } = filters;
  const isTakeable = (location: Location) => {
    const vehicle = vehiclesById.get(location.vehicle ?? '');
    return !vehicle || isVehicleTakeable(vehicle, chaptersById, chapter);
  };
  const chosenPoints = data.locations.filter(
    (location) =>
      (layer === ALL_LAYERS || location.layer === layer) &&
      (!collection || isPointOfCollection(location, collection.id, collectiblesById)),
  );
  const untakeable = chosenPoints.filter((location) => !isTakeable(location));
  const canHideVehicles =
    placeId === STATE_PLACE ? untakeable.length > 0 : countPointsIn(placeId, untakeable, regionsById) > 0;
  return { points: onlyTakeable ? chosenPoints.filter(isTakeable) : chosenPoints, canHideVehicles };
}
