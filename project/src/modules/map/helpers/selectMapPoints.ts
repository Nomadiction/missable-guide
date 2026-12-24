import type { Collectible, Location, MainFile } from '../../../libs/bundle/bundleTypes';
import { isPointOfCollection } from '../../../libs/bundle/isPointOfCollection';
import type { PlayerChapter } from '../../../libs/settings/settingsTypes';
import { ALL_LAYERS } from '../constants/mapLayers';
import { countPointsIn } from './countPointsIn';
import { isVehicleTakeable } from './isVehicleTakeable';

export interface MapPointFilters {
  placeId: string;
  // A layer name, or ALL_LAYERS.
  layer: string;
  collection: Collectible | undefined;
  onlyTakeable: boolean;
  // A point asked for by its address. The vehicle filter leaves it in, or the link would open an empty map.
  linkedPointId: string | null;
  chapter: PlayerChapter;
}

export interface MapPoints {
  points: Location[];
  // The same points with those of the other layers, so every layer can say how many it would show.
  pointsOfAllLayers: Location[];
  // True when the vehicle filter would hide a point of this place, so the checkbox is worth offering.
  canHideVehicles: boolean;
  // Vehicles the filter left out, so a search for one can say where it went.
  hiddenVehicles: Location[];
}

// The points of the whole state under the filters of the address, and whether the vehicle one would hide one here.
export function selectMapPoints(data: MainFile, filters: MapPointFilters): MapPoints {
  const collectiblesById = new Map(data.collectibles.map((record) => [record.id, record]));
  const vehiclesById = new Map(data.vehicles.map((vehicle) => [vehicle.id, vehicle]));
  const chaptersById = new Map(data.chapters.map((chapter) => [chapter.id, chapter]));
  const regionsById = new Map(data.regions.map((region) => [region.id, region]));
  const { placeId, layer, collection, onlyTakeable, linkedPointId, chapter } = filters;
  const isTakeable = (location: Location) => {
    const vehicle = vehiclesById.get(location.vehicle ?? '');
    return location.id === linkedPointId || !vehicle || isVehicleTakeable(vehicle, chaptersById, chapter);
  };
  const isOfLayer = (location: Location) => layer === ALL_LAYERS || location.layer === layer;
  const chosenPoints = data.locations.filter(
    (location) => !collection || isPointOfCollection(location, collection.id, collectiblesById),
  );
  const pointsOfAllLayers = onlyTakeable ? chosenPoints.filter(isTakeable) : chosenPoints;
  const untakeable = chosenPoints.filter((location) => isOfLayer(location) && !isTakeable(location));
  return {
    hiddenVehicles: onlyTakeable ? untakeable : [],
    points: pointsOfAllLayers.filter(isOfLayer),
    pointsOfAllLayers,
    canHideVehicles: countPointsIn(placeId, untakeable, regionsById) > 0,
  };
}
