import { memo, type ReactNode, type RefObject, useMemo, useState } from 'react';

import type { BundleManifest, Location, MainFile, Region } from '../../../libs/bundle/bundleTypes';
import { readSchemeFile } from '../../../libs/bundle/readSchemeFile';
import { readSchemeHeight } from '../../../libs/bundle/readSchemeHeight';
import { useStrings } from '../../../libs/i18n/useStrings';
import { HintText } from '../../../libs/kit/HintText';
import { LiveRegion } from '../../../libs/kit/LiveRegion';
import { Section } from '../../../libs/kit/Section';
import { useFocusOnRemoval } from '../../../libs/kit/useFocusOnRemoval';
import { useProgress } from '../../../libs/progress/useProgress';
import { useChosenSettings } from '../../../libs/settings/useChosenSettings';
import { describeFound } from '../../../libs/textSearch/describeFound';
import { STATE_PLACE } from '../constants/mapPlaces';
import { PLACE_ART } from '../constants/placeArt';
import { buildMapIndex, findOnMap } from '../helpers/findOnMap';
import { findLocationPlace } from '../helpers/findLocationPlace';
import { findNextStop } from '../helpers/findNextStop';
import { isPointInPlace } from '../helpers/isPointInPlace';
import { showMapLists } from '../helpers/showMapLists';
import type { FoundPoints } from '../hooks/useFoundPoints';
import type { MapRoute } from '../hooks/useMapRoute';
import { usePickedPoints } from '../hooks/usePickedPoints';
import { LocationList } from './LocationList';
import { MapPicture } from './MapPicture';
import { MapScheme } from './MapScheme';
import { MapSheet } from './MapSheet';
import { PlaceList } from './PlaceList';

export interface MapResultsProps {
  data: MainFile;
  manifest: BundleManifest;
  placeId: string;
  regionsById: Map<string, Region>;
  // The points the filters left, of the whole state.
  points: Location[];
  hiddenVehicles: Location[];
  // What of them this level shows.
  found: FoundPoints;
  isFiltered: boolean;
  // The points to lead the player through one after another. Empty without a route.
  route: MapRoute;
  query: string;
  // The lists over the picture, for the screen to move focus to.
  listsRef: RefObject<HTMLDivElement | null>;
  // What else the screen knows about the place, after its lists. Kept the same object between renders.
  details: ReactNode;
}

// The picture and the lists of a map level, narrowed to what the query finds. When the tiles cannot be loaded the
// scheme of plates stands in for the picture. Memoized, so a key press that has not reached them yet redraws no marker.
export const MapResults = memo(function MapResults({
  data,
  manifest,
  placeId,
  regionsById,
  points,
  hiddenVehicles,
  found,
  isFiltered,
  route,
  query,
  listsRef,
  details,
}: MapResultsProps) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const { matches, placePoints, drawn } = found;
  const isSearching = matches !== null;
  const [tilesFailed, setTilesFailed] = useState(false);
  const { doneLocations, statuses } = useProgress();
  // With ticked points hidden, a stop leaves the map on its tick, and the route goes on by itself.
  const pickedPoints = usePickedPoints(drawn, (goneId) => {
    const drawnIds = new Set(drawn.map(({ id }) => id));
    const hiddenIds = new Set(route.stops.map(({ id }) => id).filter((id) => !drawnIds.has(id)));
    return doneLocations.has(goneId) ? findNextStop(route.stops, goneId, hiddenIds)?.next?.location.id : undefined;
  });
  const [ledRoute, setLedRoute] = useState<MapRoute>();
  // Before the marks are read every point looks unticked, and the route would start from a ticked one.
  if (route !== ledRoute && statuses.locations !== 'loading') {
    setLedRoute(route);
    // The route starts by itself, unless the player has already picked a point to start from.
    const first = route.stops.find(({ id }) => !doneLocations.has(id));
    if (first && pickedPoints.pickedIds.length === 0) {
      pickedPoints.pick([first.id]);
    }
  }
  // The button that closed the card is gone with it.
  useFocusOnRemoval(pickedPoints.picked.length, listsRef, { preventScroll: true });
  const showOnMap = ({ id }: Location) =>
    tilesFailed || !drawn.some((location) => location.id === id) ? undefined : () => pickedPoints.pickAndFocus(id);
  const schemeFile = readSchemeFile(manifest, settings.language, placeId);
  const parentId = placeId === STATE_PLACE ? undefined : placeId;
  const listedPlaces = matches?.results.places ?? data.regions.filter((region) => region.parent === parentId);
  // Those the route leaves out stand in a list of their own.
  const listedPoints =
    matches?.results.points ??
    points.filter((location) => findLocationPlace(location) === placeId && !route.offMap.includes(location));
  const listedOffMap = isSearching ? [] : points.filter((location) => route.offMap.includes(location));
  const pointsTitle = matches ? strings.searchPoints : strings.mapPointsTitle;
  const foundCount = listedPlaces.length + listedPoints.length;
  const isAnswered = foundCount > 0 && matches?.isExact === true;
  const isVehicleHidden = useMemo(() => {
    if (!isSearching || isAnswered) {
      return false;
    }
    const { results, isExact } = findOnMap(query, buildMapIndex(data, hiddenVehicles, settings));
    return isExact && results.points.length > 0;
  }, [isSearching, isAnswered, query, data, hiddenVehicles, settings]);
  const describeSearch = () => {
    if (isVehicleHidden) {
      return strings.mapSearchVehicleHidden;
    }
    return foundCount === 0 && isFiltered
      ? strings.mapSearchNothingLeft(query.trim())
      : describeFound(foundCount, matches?.isExact ?? true, query, strings);
  };
  return (
    <>
      {tilesFailed ? (
        schemeFile && (
          <MapScheme
            fileName={schemeFile}
            caption={strings.mapSchemeCaption}
            height={readSchemeHeight(manifest, placeId)}
          />
        )
      ) : (
        <MapPicture
          drawn={drawn}
          framePoints={data.locations.filter((location) => isPointInPlace(placeId, location, regionsById))}
          pickedPoints={pickedPoints}
          route={route}
          guides={data.guides}
          settings={settings}
          onFail={() => setTilesFailed(true)}
          onShowOffMap={isSearching ? undefined : () => showMapLists(listsRef.current)}
        />
      )}
      <MapSheet
        title={regionsById.get(placeId)?.title ?? strings.mapListTitle}
        summary={strings.pointCount(placePoints.length)}
        listsRef={listsRef}
      >
        {listedOffMap.length > 0 && (
          <Section title={strings.mapOffMapTitle}>
            <HintText>{strings.mapOffMapHint}</HintText>
            <LocationList
              label={strings.mapOffMapTitle}
              locations={listedOffMap}
              guides={data.guides}
              settings={settings}
            />
          </Section>
        )}
        {PLACE_ART[placeId] && <img className="map-place-frame" src={PLACE_ART[placeId]} alt="" decoding="async" />}
        <LiveRegion>{matches && describeSearch()}</LiveRegion>
        {listedPlaces.length > 0 && (
          <Section title={strings.mapPlacesTitle}>
            <PlaceList
              label={strings.mapPlacesTitle}
              places={listedPlaces}
              points={points}
              regionsById={regionsById}
              settings={settings}
            />
          </Section>
        )}
        {listedPoints.length > 0 && (
          <Section title={pointsTitle}>
            <LocationList
              label={pointsTitle}
              locations={listedPoints}
              guides={data.guides}
              settings={settings}
              leadToMap={showOnMap}
            />
          </Section>
        )}
        {details}
      </MapSheet>
    </>
  );
});
