import { useSearchParams } from 'react-router';

import type { Collectible, MainFile } from '../../../libs/bundle/bundleTypes';
import { FLAG_OFF, FLAG_ON, SEARCH_PARAMS } from '../../../libs/routing/constants/routes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { ALL_LAYERS } from '../constants/mapLayers';
import { findShownCollection } from '../helpers/findShownCollection';

export interface MapFilters {
  // Every layer that has points, to choose from.
  layers: string[];
  // A layer name, or ALL_LAYERS.
  layer: string;
  // The point a link opened the map on, shown whatever the vehicle filter says.
  linkedPointId: string | null;
  collection: Collectible | undefined;
  // On by default: a vehicle of another chapter on the map only sends the player to an empty spot.
  onlyTakeable: boolean;
  onlyLeft: boolean;
  // A route through the points of the collection. Without a collection there is nothing to go through.
  isRouteOn: boolean;
  // Whether the player narrowed the map. The vehicle filter is on by itself, and a search answers for it separately.
  isFiltered: boolean;
}

// The filters of the map as the address keeps them. A value this build does not know counts as no filter.
export function useMapFilters(data: MainFile, settings: AppSettings): MapFilters {
  const [searchParams] = useSearchParams();
  const layers = [...new Set(data.locations.map((location) => location.layer))];
  const chosenLayer = searchParams.get(SEARCH_PARAMS.layer) ?? ALL_LAYERS;
  const layer = layers.includes(chosenLayer) ? chosenLayer : ALL_LAYERS;
  const collection = findShownCollection(data.collectibles, searchParams.get(SEARCH_PARAMS.collection), settings);
  const onlyTakeable = searchParams.get(SEARCH_PARAMS.onlyTakeable) !== FLAG_OFF;
  const onlyLeft = searchParams.get(SEARCH_PARAMS.onlyLeft) === FLAG_ON;
  const isRouteOn = collection !== undefined && searchParams.get(SEARCH_PARAMS.route) === FLAG_ON;
  const linkedPointId = searchParams.get(SEARCH_PARAMS.point);
  const isFiltered = layer !== ALL_LAYERS || collection !== undefined || onlyLeft;
  return { layers, layer, linkedPointId, collection, onlyTakeable, onlyLeft, isRouteOn, isFiltered };
}
