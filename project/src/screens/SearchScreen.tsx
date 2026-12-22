import { memo, useDeferredValue, useState } from 'react';
import { NavigationType, useLocation, useNavigationType, useSearchParams } from 'react-router';

import type { BundleManifest, MainFile } from '../libs/bundle/bundleTypes';
import { BundleView } from '../libs/bundle/BundleView';
import { mapPatchTitles } from '../libs/bundle/mapPatchTitles';
import { useStrings } from '../libs/i18n/useStrings';
import { BulletList } from '../libs/kit/BulletList';
import { LinkRow } from '../libs/kit/LinkRow';
import { LiveRegion } from '../libs/kit/LiveRegion';
import { RowList } from '../libs/kit/RowList';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { SearchField } from '../libs/kit/SearchField';
import { Section } from '../libs/kit/Section';
import { useMovedMarks } from '../libs/progress/useMovedMarks';
import { useProgress } from '../libs/progress/useProgress';
import { buildPath } from '../libs/routing/buildPath';
import { SEARCH_PARAMS } from '../libs/routing/constants/routes';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { classifyFactVisibility } from '../libs/spoilers/classifyFactVisibility';
import { FactList } from '../modules/facts/components/FactList';
import { LocationList } from '../modules/map/components/LocationList';
import { PlaceList } from '../modules/map/components/PlaceList';
import { MissionList } from '../modules/missions/components/MissionList';
import { ReferenceTopicList } from '../modules/reference/components/ReferenceTopicList';
import { MIN_QUERY_LENGTH, STARTER_TOPIC_IDS } from '../modules/search/constants/search';
import { searchGuide } from '../modules/search/helpers/searchGuide';
import { VehicleList } from '../modules/vehicles/components/VehicleList';

export function SearchScreen() {
  const strings = useStrings();
  const settings = useChosenSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigationType = useNavigationType();
  const addressQuery = searchParams.get(SEARCH_PARAMS.query) ?? '';
  // The field keeps what is typed itself: read back from the address it lags a key behind and drops letters.
  const [query, setQuery] = useState(addressQuery);
  // The field's own writes replace the entry; a push or a back step to a search entry brings that entry's query.
  const [seenLocationKey, setSeenLocationKey] = useState(location.key);
  if (location.key !== seenLocationKey) {
    setSeenLocationKey(location.key);
    if (navigationType !== NavigationType.Replace) {
      setQuery(addressQuery);
    }
  }
  // Results follow a beat behind the field, so a slow phone still shows every letter as it is typed.
  const shownQuery = useDeferredValue(query);
  const changeQuery = (value: string) => {
    setQuery(value);
    // Drawn at once: a link drawn with the older address takes a tap for a repeat and replaces the entry.
    setSearchParams(value ? { [SEARCH_PARAMS.query]: value } : {}, { replace: true, flushSync: true });
  };
  return (
    <>
      <ScreenTitle text={strings.search} />
      <SearchField label={strings.searchLabel} hint={strings.searchHint} value={query} onChange={changeQuery} />
      <BundleView language={settings.language}>
        {({ data, manifest }) => <SearchResults data={data} manifest={manifest} query={shownQuery} />}
      </BundleView>
    </>
  );
}

interface SearchResultsProps {
  data: MainFile;
  manifest: BundleManifest;
  query: string;
}

// Memoized, so a key press that has not reached the results yet does not search the whole guide again.
const SearchResults = memo(function SearchResults({ data, manifest, query }: SearchResultsProps) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const progress = useProgress();
  useMovedMarks(manifest.replacements);
  const results = searchGuide(query, data, settings, strings);
  const found = Object.values(results).reduce((total, records) => total + records.length, 0);
  const isTooShort = query.trim().length < MIN_QUERY_LENGTH;
  const foundStatus = found === 0 ? strings.searchNothing(query.trim()) : strings.searchFound(found);
  const status = isTooShort ? strings.searchTooShort : foundStatus;
  const starterTopics = data.topics.filter(
    (topic) => STARTER_TOPIC_IDS.includes(topic.id) && classifyFactVisibility(topic, settings) === 'shown',
  );
  const regionsById = new Map(data.regions.map((region) => [region.id, region]));
  return (
    <>
      <LiveRegion>{status}</LiveRegion>
      {isTooShort && starterTopics.length > 0 && (
        <Section title={strings.searchStartersTitle}>
          <ReferenceTopicList label={strings.searchStartersTitle} topics={starterTopics} settings={settings} />
        </Section>
      )}
      {results.topics.length > 0 && (
        <Section title={strings.searchTopics}>
          <ReferenceTopicList label={strings.searchTopics} topics={results.topics} settings={settings} />
        </Section>
      )}
      {results.sections.length > 0 && (
        <Section title={strings.searchSections}>
          <RowList label={strings.searchSections}>
            {results.sections.map(({ topic, section }) => (
              <LinkRow
                key={`${topic.id}/${section.id}`}
                to={buildPath('topic', { topicId: topic.id }, { [SEARCH_PARAMS.section]: section.id })}
                title={section.title}
                subtitle={topic.title}
              />
            ))}
          </RowList>
        </Section>
      )}
      {results.missions.length > 0 && (
        <Section title={strings.searchMissions}>
          <MissionList
            label={strings.searchMissions}
            missions={results.missions}
            settings={settings}
            pointOfNoReturn={null}
            doneMissionIds={progress.doneMissions}
          />
        </Section>
      )}
      {results.places.length > 0 && (
        <Section title={strings.searchPlaces}>
          <PlaceList
            label={strings.searchPlaces}
            places={results.places}
            points={data.locations}
            regionsById={regionsById}
            settings={settings}
          />
        </Section>
      )}
      {results.points.length > 0 && (
        <Section title={strings.searchPoints}>
          <LocationList label={strings.searchPoints} locations={results.points} settings={settings} />
        </Section>
      )}
      {results.vehicles.length > 0 && (
        <Section title={strings.searchVehicles}>
          <VehicleList label={strings.searchVehicles} vehicles={results.vehicles} settings={settings} />
        </Section>
      )}
      {results.collections.length > 0 && (
        <Section title={strings.searchCollections}>
          <RowList label={strings.searchCollections}>
            {results.collections.map((collection) => (
              <LinkRow key={collection.id} to={buildPath('progress')} title={collection.title} />
            ))}
          </RowList>
        </Section>
      )}
      {results.tips.length > 0 && (
        <Section title={strings.searchTips}>
          <BulletList label={strings.searchTips} items={results.tips} />
        </Section>
      )}
      {results.facts.length > 0 && (
        <Section title={strings.searchFacts}>
          <FactList
            facts={results.facts}
            settings={settings}
            patchTitles={mapPatchTitles(data.patches)}
            sourcesFile={manifest.sources}
          />
        </Section>
      )}
    </>
  );
});
