import { useDeferredValue, useMemo, useRef } from 'react';
import { useParams } from 'react-router';

import type { Region } from '../libs/bundle/bundleTypes';
import { BundleView, type ReadyBundle } from '../libs/bundle/BundleView';
import { useStrings } from '../libs/i18n/useStrings';
import { Button } from '../libs/kit/Button';
import { HintText } from '../libs/kit/HintText';
import { Notice } from '../libs/kit/Notice';
import { ScreenHero } from '../libs/kit/ScreenHero';
import { toRockstarFrame } from '../libs/art/toRockstarFrame';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { SearchField } from '../libs/kit/SearchField';
import { useFocusOnRemoval } from '../libs/kit/useFocusOnRemoval';
import { ProgressReadNotice } from '../libs/progress/ProgressReadNotice';
import { useMovedMarks } from '../libs/progress/useMovedMarks';
import { useProgress } from '../libs/progress/useProgress';
import { SEARCH_PARAMS } from '../libs/routing/constants/routes';
import { useAddressQuery } from '../libs/routing/useAddressQuery';
import { isQueryTooShort } from '../libs/textSearch/isQueryTooShort';
import { useSetSearchParam } from '../libs/routing/useSetSearchParam';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { classifyFactVisibility } from '../libs/spoilers/classifyFactVisibility';
import { MapFilterFields } from '../modules/map/components/MapFilterFields';
import { MapResults } from '../modules/map/components/MapResults';
import { MapStage } from '../modules/map/components/MapStage';
import { STATE_PLACE } from '../modules/map/constants/mapPlaces';
import { PLACE_ART } from '../modules/map/constants/placeArt';
import { useMapFilters } from '../modules/map/hooks/useMapFilters';
import { useMapPoints } from '../modules/map/hooks/useMapPoints';
import { NotFoundScreen } from './NotFoundScreen';

// Leonida by levels: the state, a county, a region, a district. Each level draws the points inside it that have
// coordinates on the map, lists its places with the number of points in them, and the points known right there.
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
  return <MapLevel bundle={bundle} place={place} regionsById={regionsById} />;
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
  const { points, hiddenVehicles, ...canHide } = useMapPoints(data, placeId, filters, settings, doneLocations);
  const focusLists = () => listsRef.current?.focus({ preventScroll: true });
  // With ticked points hidden, the card goes with the tick pressed on it. Points still to visit are counted, not those
  // on screen, since a filter shortens the list without taking the pressed button away.
  const leftCount = onlyLeft && statuses.locations === 'ready' ? data.locations.length - doneLocations.size : null;
  useFocusOnRemoval(leftCount, listsRef, { preventScroll: true });
  const showAllPoints = () => {
    setSearchParam(SEARCH_PARAMS.collection, null);
    // The pressed button goes with its notice, so focus moves to the places it widened instead of the page.
    listsRef.current?.focus();
  };
  return (
    <>
      {place && (
        <ScreenHero picture={toRockstarFrame(PLACE_ART[placeId], strings.rockstarFrameCredit)} size="short">
          <ScreenTitle text={place.title} />
        </ScreenHero>
      )}
      <MapStage
        covers={place ? 'width' : 'screen'}
        isSearching={!place && !isQueryTooShort(shownQuery)}
        listsRef={listsRef}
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
            <MapFilterFields filters={filters} canHide={canHide} onBoxGone={focusLists} />
            <ProgressReadNotice records={['locations']} />
            {collection && (
              <Notice>
                <p>{strings.mapCollectionFilter(collection.title)}</p>
                <Button variant="secondary" onClick={showAllPoints}>
                  {strings.mapShowAllPoints}
                </Button>
              </Notice>
            )}
          </>
        }
      >
        <MapResults
          listsRef={listsRef}
          data={data}
          manifest={manifest}
          placeId={placeId}
          regionsById={regionsById}
          points={points}
          hiddenVehicles={hiddenVehicles}
          isFiltered={filters.isFiltered}
          query={place ? '' : shownQuery}
        />
      </MapStage>
    </>
  );
}
