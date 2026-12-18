import { useParams, useSearchParams } from 'react-router';

import type { ReadyBundle } from '../libs/bundle/BundleView';
import { BundleView } from '../libs/bundle/BundleView';
import { mapPatchTitles } from '../libs/bundle/mapPatchTitles';
import { useStrings } from '../libs/i18n/useStrings';
import { CheckboxField } from '../libs/kit/CheckboxField';
import { Fieldset } from '../libs/kit/Fieldset';
import { LiveRegion } from '../libs/kit/LiveRegion';
import { Notice } from '../libs/kit/Notice';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { FLAG_ON, SEARCH_PARAMS } from '../libs/routing/constants/routes';
import { useSetSearchParam } from '../libs/routing/useSetSearchParam';
import { readStoryChapter } from '../libs/settings/readStoryChapter';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { classifyFactVisibility } from '../libs/spoilers/classifyFactVisibility';
import { FactList } from '../modules/facts/components/FactList';
import { filterFacts } from '../modules/facts/helpers/filterFacts';
import { nameTopic } from '../modules/reference/helpers/nameTopic';
import { NotFoundScreen } from './NotFoundScreen';

export function TopicScreen() {
  const settings = useChosenSettings();
  return <BundleView language={settings.language}>{(bundle) => <TopicContent bundle={bundle} />}</BundleView>;
}

function TopicContent({ bundle }: { bundle: ReadyBundle }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const { topicId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const setSearchParam = useSetSearchParam();
  const topic = bundle.data.topics.find((candidate) => candidate.id === topicId);
  if (!topic) {
    return <NotFoundScreen />;
  }
  const filters = {
    onlyMissable: searchParams.get(SEARCH_PARAMS.onlyMissable) === FLAG_ON,
    onlyMyChapter: searchParams.get(SEARCH_PARAMS.onlyMyChapter) === FLAG_ON,
  };
  const setFilter = (param: string, on: boolean) => setSearchParam(param, on ? FLAG_ON : null);
  const topicFacts = bundle.data.facts.filter((fact) => fact.topic === topic.id);
  const shown = filterFacts(topicFacts, filters, settings.chapter);
  const hasChapter = readStoryChapter(settings.chapter) !== null;
  // Blaming the filters reads wrong when none is on; the chapter filter left in an address is hidden without a chapter.
  const filterIsOn = filters.onlyMissable || (filters.onlyMyChapter && hasChapter);
  const emptyText = filterIsOn ? strings.noFactsForFilters : strings.noFactsInTopic;
  // A topic whose every fact waits for a later chapter says so once, instead of a column of equal stubs under filters
  // with nothing to filter.
  const closed = topicFacts.filter((fact) => classifyFactVisibility(fact, settings) === 'until-chapter');
  if (topicFacts.length > 0 && closed.length === topicFacts.length) {
    const opensAt = Math.min(...closed.map((fact) => fact.chapter_min));
    return (
      <>
        <ScreenTitle text={nameTopic(topic, settings, strings)} />
        <Notice>
          <p>{strings.closedTopicFacts(closed.length, opensAt)}</p>
        </Notice>
      </>
    );
  }
  return (
    <>
      <ScreenTitle text={nameTopic(topic, settings, strings)} />
      <Fieldset legend={strings.filters}>
        <CheckboxField
          label={strings.onlyMissable}
          checked={filters.onlyMissable}
          onChange={(on) => setFilter(SEARCH_PARAMS.onlyMissable, on)}
        />
        {hasChapter && (
          <CheckboxField
            label={strings.onlyMyChapter}
            checked={filters.onlyMyChapter}
            onChange={(on) => setFilter(SEARCH_PARAMS.onlyMyChapter, on)}
          />
        )}
      </Fieldset>
      <LiveRegion>{shown.length === 0 ? emptyText : ''}</LiveRegion>
      <FactList
        facts={shown}
        settings={settings}
        patchTitles={mapPatchTitles(bundle.data.patches)}
        sourcesFile={bundle.manifest.sources}
      />
    </>
  );
}
