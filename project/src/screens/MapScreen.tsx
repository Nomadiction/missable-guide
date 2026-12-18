import { useRef } from 'react';
import { useParams, useSearchParams } from 'react-router';

import { BundleView, type ReadyBundle } from '../libs/bundle/BundleView';
import { readSchemeFile } from '../libs/bundle/readSchemeFile';
import { readSchemeHeight } from '../libs/bundle/readSchemeHeight';
import { useStrings } from '../libs/i18n/useStrings';
import { Button } from '../libs/kit/Button';
import { CheckboxField } from '../libs/kit/CheckboxField';
import { CreditedPicture } from '../libs/kit/CreditedPicture';
import { ChoiceGroup } from '../libs/kit/ChoiceGroup';
import { HintText } from '../libs/kit/HintText';
import { Notice } from '../libs/kit/Notice';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { Section } from '../libs/kit/Section';
import { FLAG_ON, SEARCH_PARAMS } from '../libs/routing/constants/routes';
import { useSetSearchParam } from '../libs/routing/useSetSearchParam';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { classifyFactVisibility } from '../libs/spoilers/classifyFactVisibility';
import { LocationList } from '../modules/map/components/LocationList';
import { MapScheme } from '../modules/map/components/MapScheme';
import { PlaceList } from '../modules/map/components/PlaceList';
import { ALL_LAYERS } from '../modules/map/constants/mapLayers';
import { STATE_PLACE } from '../modules/map/constants/mapPlaces';
import { PLACE_ART } from '../modules/map/constants/placeArt';
import { findShownCollection } from '../modules/map/helpers/findShownCollection';
import { findLocationPlace } from '../modules/map/helpers/findLocationPlace';
import { selectMapPoints } from '../modules/map/helpers/selectMapPoints';
import { NotFoundScreen } from './NotFoundScreen';

// The scheme of Leonida by levels: the state, a county, a region, a district. Each level shows its places with
// the number of points in them and the points known right there.
export function MapScreen() {
  const settings = useChosenSettings();
  return <BundleView language={settings.language}>{(bundle) => <MapContent bundle={bundle} />}</BundleView>;
}

function MapContent({ bundle }: { bundle: ReadyBundle }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const { placeId = STATE_PLACE } = useParams();
  const [searchParams] = useSearchParams();
  const setSearchParam = useSetSearchParam();
  const contentRef = useRef<HTMLDivElement>(null);
  const { data, manifest } = bundle;
  const regionsById = new Map(data.regions.map((region) => [region.id, region]));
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
  const layers = [...new Set(data.locations.map((location) => location.layer))];
  const chosenLayer = searchParams.get(SEARCH_PARAMS.layer) ?? ALL_LAYERS;
  const layer = layers.includes(chosenLayer) ? chosenLayer : ALL_LAYERS;
  const collection = findShownCollection(data.collectibles, searchParams.get(SEARCH_PARAMS.collection), settings);
  const onlyTakeable = searchParams.get(SEARCH_PARAMS.onlyTakeable) === FLAG_ON;
  const filters = { placeId, layer, collection, onlyTakeable, chapter: settings.chapter };
  const { points, canHideVehicles } = selectMapPoints(data, filters);
  const children = data.regions.filter((region) => region.parent === place?.id);
  const here = points.filter((location) => findLocationPlace(location) === placeId);
  const schemeFile = readSchemeFile(manifest, settings.language, placeId);
  const placeArt = PLACE_ART[placeId];
  const showAllPoints = () => {
    setSearchParam(SEARCH_PARAMS.collection, null);
    // The pressed button goes with its notice, so focus moves to the places it widened instead of the page.
    contentRef.current?.focus();
  };
  return (
    <>
      <ScreenTitle text={place ? place.title : strings.mapTitle} />
      {placeArt && <CreditedPicture imageUrl={placeArt} credit={strings.rockstarFrameCredit} />}
      <ChoiceGroup
        legend={strings.mapLayerLegend}
        choices={[ALL_LAYERS, ...layers].map((value) => ({
          value,
          label: value === ALL_LAYERS ? strings.allLayers : strings.layerName(value),
        }))}
        value={layer}
        onChange={(next) => setSearchParam(SEARCH_PARAMS.layer, next)}
        look="chips"
      />
      {canHideVehicles && (
        <CheckboxField
          label={strings.hideUntakeableVehicles}
          checked={onlyTakeable}
          onChange={(on) => setSearchParam(SEARCH_PARAMS.onlyTakeable, on ? FLAG_ON : null)}
        />
      )}
      {collection && (
        <Notice>
          <p>{strings.mapCollectionFilter(collection.title)}</p>
          <Button variant="secondary" onClick={showAllPoints}>
            {strings.mapShowAllPoints}
          </Button>
        </Notice>
      )}
      <div ref={contentRef} tabIndex={-1}>
        {schemeFile && (
          <MapScheme
            fileName={schemeFile}
            caption={strings.mapAttribution(manifest.attribution)}
            height={readSchemeHeight(manifest, placeId)}
          />
        )}
        {children.length > 0 && (
          <Section title={strings.mapPlacesTitle}>
            <PlaceList
              label={strings.mapPlacesTitle}
              places={children}
              points={points}
              regionsById={regionsById}
              settings={settings}
            />
          </Section>
        )}
        {here.length > 0 && (
          <Section title={strings.mapPointsTitle}>
            <LocationList label={strings.mapPointsTitle} locations={here} settings={settings} />
          </Section>
        )}
      </div>
    </>
  );
}
