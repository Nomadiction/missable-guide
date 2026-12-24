import { useMemo } from 'react';

import { isPointOfCollection } from '../../../libs/bundle/isPointOfCollection';
import type { Collectible, MainFile, Region } from '../../../libs/bundle/bundleTypes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { isPointInPlace } from '../helpers/isPointInPlace';
import { planRoute } from '../helpers/planRoute';
import { type DrawnLocation, selectDrawnLocations } from '../../../libs/spoilers/selectDrawnLocations';

interface MapRouteOptions {
  data: MainFile;
  placeId: string;
  regionsById: Map<string, Region>;
  collection: Collectible | undefined;
  settings: AppSettings;
}

// The points of a collection in this place in the order to visit them, or nothing without a collection. Ticked points
// keep their place in it, so the order does not change under a player who follows it.
export function useMapRoute({ data, placeId, regionsById, collection, settings }: MapRouteOptions): DrawnLocation[] {
  return useMemo(() => {
    if (!collection) {
      return [];
    }
    const collectiblesById = new Map(data.collectibles.map((record) => [record.id, record]));
    const points = data.locations.filter(
      (location) =>
        isPointOfCollection(location, collection.id, collectiblesById) &&
        isPointInPlace(placeId, location, regionsById),
    );
    return planRoute(selectDrawnLocations(points, settings));
  }, [data, placeId, regionsById, collection, settings]);
}
