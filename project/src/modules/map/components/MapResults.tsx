import { memo, useMemo } from 'react';

import type { BundleManifest, Location, MainFile, Region } from '../../../libs/bundle/bundleTypes';
import { readSchemeFile } from '../../../libs/bundle/readSchemeFile';
import { readSchemeHeight } from '../../../libs/bundle/readSchemeHeight';
import { useStrings } from '../../../libs/i18n/useStrings';
import { LiveRegion } from '../../../libs/kit/LiveRegion';
import { Section } from '../../../libs/kit/Section';
import { useChosenSettings } from '../../../libs/settings/useChosenSettings';
import { describeFound } from '../../../libs/textSearch/describeFound';
import { isQueryTooShort } from '../../../libs/textSearch/isQueryTooShort';
import { STATE_PLACE } from '../constants/mapPlaces';
import { buildMapIndex, findOnMap } from '../helpers/findOnMap';
import { findLocationPlace } from '../helpers/findLocationPlace';
import { isPointInPlace } from '../helpers/isPointInPlace';
import { LocationList } from './LocationList';
import { MapPicture } from './MapPicture';
import { PlaceList } from './PlaceList';

export interface MapResultsProps {
  data: MainFile;
  manifest: BundleManifest;
  placeId: string;
  regionsById: Map<string, Region>;
  // The points the filters left, of the whole state.
  points: Location[];
  isFiltered: boolean;
  query: string;
}

// The picture and the lists of a map level, narrowed to what the query finds. Memoized, so a key press that has not
// reached them yet redraws no marker.
export const MapResults = memo(function MapResults({
  data,
  manifest,
  placeId,
  regionsById,
  points,
  isFiltered,
  query,
}: MapResultsProps) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const isSearching = !isQueryTooShort(query);
  const index = useMemo(
    () => (isSearching ? buildMapIndex(data, points, settings) : null),
    [isSearching, data, points, settings],
  );
  const matches = useMemo(() => index && findOnMap(query, index), [index, query]);
  const foundPoints = matches?.results.points ?? points;
  const placePoints = useMemo(
    () => foundPoints.filter((location) => isPointInPlace(placeId, location, regionsById)),
    [foundPoints, placeId, regionsById],
  );
  const parentId = placeId === STATE_PLACE ? undefined : placeId;
  const listedPlaces = matches?.results.places ?? data.regions.filter((region) => region.parent === parentId);
  const listedPoints = matches?.results.points ?? points.filter((location) => findLocationPlace(location) === placeId);
  const pointsTitle = matches ? strings.searchPoints : strings.mapPointsTitle;
  const foundCount = listedPlaces.length + listedPoints.length;
  const status =
    foundCount === 0 && isFiltered
      ? strings.mapSearchNothingLeft(query.trim())
      : describeFound(foundCount, matches?.isExact ?? true, query, strings);
  return (
    <>
      {/* A new level is a new picture, so a pick or a tile failure of the last level does not carry over. */}
      <MapPicture
        key={placeId}
        points={placePoints}
        framePoints={data.locations.filter((location) => isPointInPlace(placeId, location, regionsById))}
        settings={settings}
        schemeFile={readSchemeFile(manifest, settings.language, placeId)}
        schemeHeight={readSchemeHeight(manifest, placeId)}
        attribution={manifest.attribution}
      />
      <LiveRegion>{matches && status}</LiveRegion>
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
          <LocationList label={pointsTitle} locations={listedPoints} settings={settings} />
        </Section>
      )}
    </>
  );
});
