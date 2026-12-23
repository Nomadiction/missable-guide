import { useMemo } from 'react';

import type { MainFile } from '../../../libs/bundle/bundleTypes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { isPointInPlace } from '../helpers/isPointInPlace';
import { selectMapPoints, type MapPoints } from '../helpers/selectMapPoints';
import type { MapFilters } from './useMapFilters';

export interface ShownMapPoints extends MapPoints {
  // True when a ticked point of this place could be left out, so the checkbox is worth offering.
  canHideDone: boolean;
}

// The points the filters leave. The list stays the same object on a tick that hides nothing, so the map is not redrawn
// and the search is not indexed again.
export function useMapPoints(
  data: MainFile,
  placeId: string,
  { layer, collection, onlyTakeable, onlyLeft }: MapFilters,
  { chapter }: AppSettings,
  doneIds: ReadonlySet<string>,
): ShownMapPoints {
  const {
    points: chosenPoints,
    canHideVehicles,
    hiddenVehicles,
  } = useMemo(
    () => selectMapPoints(data, { placeId, layer, collection, onlyTakeable, chapter }),
    [data, placeId, layer, collection, onlyTakeable, chapter],
  );
  const points = useMemo(
    () => (onlyLeft ? chosenPoints.filter(({ id }) => !doneIds.has(id)) : chosenPoints),
    [onlyLeft, chosenPoints, doneIds],
  );
  const regionsById = useMemo(() => new Map(data.regions.map((region) => [region.id, region])), [data]);
  const canHideDone = chosenPoints.some(
    (location) => doneIds.has(location.id) && isPointInPlace(placeId, location, regionsById),
  );
  return { points, canHideVehicles, hiddenVehicles, canHideDone };
}
