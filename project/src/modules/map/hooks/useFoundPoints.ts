import { useMemo } from 'react';

import type { Location, MainFile, Region } from '../../../libs/bundle/bundleTypes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { type DrawnLocation, selectDrawnLocations } from '../../../libs/spoilers/selectDrawnLocations';
import { isQueryTooShort } from '../../../libs/textSearch/isQueryTooShort';
import { buildMapIndex, findOnMap } from '../helpers/findOnMap';
import { isPointInPlace } from '../helpers/isPointInPlace';

interface FoundPointsOptions {
  data: MainFile;
  placeId: string;
  regionsById: Map<string, Region>;
  // The points the filters left, of the whole state.
  points: Location[];
  query: string;
  settings: AppSettings;
}

export interface FoundPoints {
  // What the query finds, or null while nothing is asked.
  matches: ReturnType<typeof findOnMap> | null;
  // The points of this level that are left after the filters and the query.
  placePoints: Location[];
  // Those of them the map can draw.
  drawn: DrawnLocation[];
}

// One answer for the map, its legend and its lists, so they never disagree on what is on screen. The object stays the
// same until what it holds changes, since the map draws its markers again for a new one.
export function useFoundPoints({ data, placeId, regionsById, points, query, settings }: FoundPointsOptions) {
  const isSearching = !isQueryTooShort(query);
  const index = useMemo(
    () => (isSearching ? buildMapIndex(data, points, settings) : null),
    [isSearching, data, points, settings],
  );
  return useMemo((): FoundPoints => {
    const matches = index && findOnMap(query, index);
    const placePoints = (matches?.results.points ?? points).filter((point) =>
      isPointInPlace(placeId, point, regionsById),
    );
    return { matches, placePoints, drawn: selectDrawnLocations(placePoints, settings) };
  }, [index, query, points, placeId, regionsById, settings]);
}
