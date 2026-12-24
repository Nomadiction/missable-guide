import { useMemo } from 'react';

import type { Location, MainFile } from '../../../libs/bundle/bundleTypes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { countLayers } from '../helpers/countLayers';
import { isPointInPlace } from '../helpers/isPointInPlace';
import { selectMapPoints } from '../helpers/selectMapPoints';
import type { MapFilters } from './useMapFilters';

export interface ShownMapPoints {
  points: Location[];
  // Vehicles the filter left out, so a search for one can say where it went.
  hiddenVehicles: Location[];
  // True when the vehicle filter would hide a point of this place, so it is worth offering.
  canHideVehicles: boolean;
  // How many points of this place each layer would show.
  layerCounts: ReadonlyMap<string, number>;
  // The points of this place and of the chosen layer, ticked and all, whether ticked ones are hidden or not.
  doneCount: number;
  totalCount: number;
}

// The points the filters leave. The list stays the same object on a tick that hides nothing, so the map is not redrawn
// and the search is not indexed again.
export function useMapPoints(
  data: MainFile,
  placeId: string,
  { layer, collection, onlyTakeable, onlyLeft, linkedPointId }: MapFilters,
  { chapter }: AppSettings,
  doneIds: ReadonlySet<string>,
): ShownMapPoints {
  const {
    points: chosenPoints,
    pointsOfAllLayers,
    canHideVehicles,
    hiddenVehicles,
  } = useMemo(
    () => selectMapPoints(data, { placeId, layer, collection, onlyTakeable, linkedPointId, chapter }),
    [data, placeId, layer, collection, onlyTakeable, linkedPointId, chapter],
  );
  const points = useMemo(
    () => (onlyLeft ? chosenPoints.filter(({ id }) => !doneIds.has(id)) : chosenPoints),
    [onlyLeft, chosenPoints, doneIds],
  );
  const regionsById = useMemo(() => new Map(data.regions.map((region) => [region.id, region])), [data]);
  const isHere = (location: Location) => isPointInPlace(placeId, location, regionsById);
  const isLeft = ({ id }: Location) => !onlyLeft || !doneIds.has(id);
  const placePoints = chosenPoints.filter(isHere);
  return {
    points,
    hiddenVehicles,
    canHideVehicles,
    layerCounts: countLayers(pointsOfAllLayers.filter((location) => isHere(location) && isLeft(location))),
    doneCount: placePoints.filter(({ id }) => doneIds.has(id)).length,
    totalCount: placePoints.length,
  };
}
