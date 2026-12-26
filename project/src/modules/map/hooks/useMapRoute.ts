import { useMemo } from 'react';

import { isPointOfCollection } from '../../../libs/bundle/isPointOfCollection';
import type { Collectible, Location, MainFile, Region } from '../../../libs/bundle/bundleTypes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { keepShown } from '../../../libs/spoilers/keepShown';
import { isPointClosed } from '../helpers/isPointClosed';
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

export interface MapRoute {
  // The points in the order to visit them.
  stops: DrawnLocation[];
  // The points of the same collection no source gives a spot for, so the way cannot lead to them.
  offMap: Location[];
}

// The points of a collection still there in this place, or nothing without a collection. Ticked points keep their place
// in the order, so it does not change under a player who follows it.
export function useMapRoute({ data, placeId, regionsById, collection, settings }: MapRouteOptions): MapRoute {
  return useMemo(() => {
    if (!collection) {
      return { stops: [], offMap: [] };
    }
    const collectiblesById = new Map(data.collectibles.map((record) => [record.id, record]));
    const points = keepShown(
      data.locations.filter(
        (location) =>
          isPointOfCollection(location, collection.id, collectiblesById) &&
          isPointInPlace(placeId, location, regionsById) &&
          !isPointClosed(location, data.chapters, settings),
      ),
      settings,
    );
    const drawn = selectDrawnLocations(points, settings);
    const drawnIds = new Set(drawn.map(({ id }) => id));
    return { stops: planRoute(drawn), offMap: points.filter(({ id }) => !drawnIds.has(id)) };
  }, [data, placeId, regionsById, collection, settings]);
}
