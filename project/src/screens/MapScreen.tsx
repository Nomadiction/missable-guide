import { useDeferredValue, useMemo, useRef } from 'react';
import { useParams } from 'react-router';

import type { Location, Region } from '../libs/bundle/bundleTypes';
import { BundleView, type ReadyBundle } from '../libs/bundle/BundleView';
import { useStrings } from '../libs/i18n/useStrings';
import { HintText } from '../libs/kit/HintText';
import { LinkRow } from '../libs/kit/LinkRow';
import { RowList } from '../libs/kit/RowList';
import { ScreenHero } from '../libs/kit/ScreenHero';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { SearchField } from '../libs/kit/SearchField';
import { useFocusOnRemoval } from '../libs/kit/useFocusOnRemoval';
import { ProgressReadNotice } from '../libs/progress/ProgressReadNotice';
import { useMovedMarks } from '../libs/progress/useMovedMarks';
import { useProgress } from '../libs/progress/useProgress';
import { FLAG_ON, SEARCH_PARAMS } from '../libs/routing/constants/routes';
import { useAddressQuery } from '../libs/routing/useAddressQuery';
import { useSetSearchParam } from '../libs/routing/useSetSearchParam';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { classifyFactVisibility } from '../libs/spoilers/classifyFactVisibility';
import type { DrawnLocation } from '../libs/spoilers/selectDrawnLocations';
import { ClosedPointNotice } from '../modules/map/components/ClosedPointNotice';
import { CollectionBar } from '../modules/map/components/CollectionBar';
import { MapFilterFields } from '../modules/map/components/MapFilterFields';
import { MapFilterMenu } from '../modules/map/components/MapFilterMenu';
import { MapLegend } from '../modules/map/components/MapLegend';
import { MapResults } from '../modules/map/components/MapResults';
import { MapStage } from '../modules/map/components/MapStage';
import { STATE_PLACE } from '../modules/map/constants/mapPlaces';
import { PLACE_ART } from '../modules/map/constants/placeArt';
import { countPointsIn } from '../modules/map/helpers/countPointsIn';
import { useFoundPoints } from '../modules/map/hooks/useFoundPoints';
import { useMapFilters } from '../modules/map/hooks/useMapFilters';
import { useMapPoints } from '../modules/map/hooks/useMapPoints';
import { useMapRoute } from '../modules/map/hooks/useMapRoute';
import { usePlacePath } from '../modules/map/hooks/usePlacePath';
import { NotFoundScreen } from './NotFoundScreen';
import { PlaceDetails } from './PlaceDetails';

// One list for every render without a route, since a new one would start a route again.
const NO_POINTS: Location[] = [];
const NO_ROUTE: DrawnLocation[] = [];

// Leonida by levels: the state, a county, a region, a district. Each level draws the points inside it that have
// coordinates on the map, lists its places with the number of points in them, and the points known right there. A
// place also tells what the guide knows about it.
// Without the map's tiles the level shows its scheme of plates instead.
export function MapScreen() {
  const settings = useChosenSettings();
  return <BundleView language={settings.language}>{(bundle) => <MapContent bundle={bundle} />}</BundleView>;
}

function MapContent({ bundle }: { bundle: ReadyBundle }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const { placeId = STATE_PLACE } = useParams();
  const { data, manifest } = bundle;
  useMovedMarks(manifest.replacements);
  const regionsById = useMemo(() => new Map(data.regions.map((region) => [region.id, region])), [data]);
  const place = regionsById.get(placeId);
  if (placeId !== STATE_PLACE && !place) {
    return <NotFoundScreen />;
  }
  // A place of a later chapter, opened by its address, keeps what is inside closed too.
  if (place && classifyFactVisibility(place, settings) !== 'shown') {
    return (
      <>
        <ScreenTitle text={strings.mapTitle} />
        <HintText>{strings.lockedPlace(place.chapter_min)}</HintText>
      </>
    );
  }
  const isEmpty = place && countPointsIn(place.id, data.locations, regionsById) === 0;
  // An empty map would only say that nothing is on it. Places inside still need their list, which the map level has.
  if (isEmpty && !data.regions.some((region) => region.parent === place.id)) {
    return <PlaceWithoutPoints bundle={bundle} place={place} parent={regionsById.get(place.parent ?? '')} />;
  }
  return <MapLevel bundle={bundle} place={place} regionsById={regionsById} />;
}

interface PlaceWithoutPointsProps {
  bundle: ReadyBundle;
  place: Region;
  parent: Region | undefined;
}

function PlaceWithoutPoints({ bundle, place, parent }: PlaceWithoutPointsProps) {
  const strings = useStrings();
  const buildPlacePath = usePlacePath();
  return (
    <>
      <ScreenHero imageUrl={PLACE_ART[place.id]} size="short">
        <ScreenTitle text={place.title} />
      </ScreenHero>
      <HintText>{strings.placeWithoutPoints}</HintText>
      {parent && (
        <RowList label={strings.mapPlacesTitle}>
          <LinkRow to={buildPlacePath(parent.id)} title={strings.placeOnMap(parent.title)} />
        </RowList>
      )}
      <PlaceDetails bundle={bundle} place={place} points={NO_POINTS} />
    </>
  );
}

interface MapLevelProps {
  bundle: ReadyBundle;
  // None for the whole state.
  place: Region | undefined;
  regionsById: Map<string, Region>;
}

function MapLevel({ bundle, place, regionsById }: MapLevelProps) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const setSearchParam = useSetSearchParam();
  const listsRef = useRef<HTMLDivElement>(null);
  const { statuses, doneLocations } = useProgress();
  const [query, changeQuery] = useAddressQuery();
  // The map follows a beat behind the field, so a slow phone still shows every letter as it is typed.
  const shownQuery = useDeferredValue(query);
  const { data, manifest } = bundle;
  const placeId = place?.id ?? STATE_PLACE;
  const filters = useMapFilters(data, settings);
  const { collection, onlyLeft } = filters;
  const stops = useMapRoute({ data, placeId, regionsById, collection, settings });
  const linkedPoint = data.locations.find(({ id }) => id === filters.linkedPointId);
  const shown = useMapPoints(data, placeId, filters, settings, doneLocations);
  // With ticked points hidden, the card goes with the tick pressed on it. Points still to visit are counted, not those
  // on screen, since a filter shortens the list without taking the pressed button away.
  const leftCount = onlyLeft && statuses.locations === 'ready' ? data.locations.length - doneLocations.size : null;
  useFocusOnRemoval(leftCount, listsRef, { preventScroll: true });
  const shownAnswer = place ? '' : shownQuery;
  const found = useFoundPoints({ data, placeId, regionsById, points: shown.points, query: shownAnswer, settings });
  // The same object while nothing in it changes, or a key press in the search would draw every list again.
  const details = useMemo(
    () => place && <PlaceDetails bundle={bundle} place={place} points={shown.points} />,
    [bundle, place, shown.points],
  );
  const showAllPoints = () => {
    setSearchParam(SEARCH_PARAMS.collection, null);
    // The pressed button goes with its notice, so focus moves to the places it widened instead of the page.
    listsRef.current?.focus({ preventScroll: true });
  };
  return (
    <MapStage
      title={place?.title ?? strings.mapTitle}
      isSearching={found.matches !== null}
      tools={
        <>
          <MapFilterMenu filters={filters} shown={shown} />
          <MapLegend drawn={found.drawn} pointCount={found.placePoints.length} />
        </>
      }
      controls={
        <>
          {/* The field is on the map of the whole state only, since it searches all of it. */}
          {!place && (
            <SearchField
              label={strings.mapSearchLabel}
              hint={strings.mapSearchHint}
              value={query}
              onChange={changeQuery}
            />
          )}
          <MapFilterFields filters={filters} shown={shown} />
          <ProgressReadNotice records={['locations']} />
          {linkedPoint && (
            <ClosedPointNotice
              location={linkedPoint}
              settings={settings}
              onDismiss={() => setSearchParam(SEARCH_PARAMS.point, null)}
            />
          )}
          {collection && (
            <CollectionBar
              collection={collection}
              hasRoute={stops.length > 1}
              isRouteOn={filters.isRouteOn}
              onRouteChange={(isOn) => setSearchParam(SEARCH_PARAMS.route, isOn ? FLAG_ON : null)}
              onClose={showAllPoints}
            />
          )}
        </>
      }
    >
      {/* A new level is a new map, so a pick or a tile failure of the last level does not carry over. */}
      <MapResults
        key={placeId}
        listsRef={listsRef}
        data={data}
        manifest={manifest}
        placeId={placeId}
        regionsById={regionsById}
        points={shown.points}
        hiddenVehicles={shown.hiddenVehicles}
        found={found}
        isFiltered={filters.isFiltered}
        route={filters.isRouteOn ? stops : NO_ROUTE}
        query={shownAnswer}
        details={details}
      />
    </MapStage>
  );
}
