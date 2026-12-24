import { Fragment } from 'react';
import { useParams, useSearchParams } from 'react-router';

import type { Fact, Topic } from '../libs/bundle/bundleTypes';
import type { ReadyBundle } from '../libs/bundle/BundleView';
import { BundleView } from '../libs/bundle/BundleView';
import { mapPatchTitles } from '../libs/bundle/mapPatchTitles';
import { useStrings } from '../libs/i18n/useStrings';
import { LiveRegion } from '../libs/kit/LiveRegion';
import { Notice } from '../libs/kit/Notice';
import { ScreenHero } from '../libs/kit/ScreenHero';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { Section } from '../libs/kit/Section';
import { TipCarousel } from '../libs/kit/TipCarousel';
import { FLAG_ON, SEARCH_PARAMS } from '../libs/routing/constants/routes';
import { useSetSearchParam } from '../libs/routing/useSetSearchParam';
import { readStoryChapter } from '../libs/settings/readStoryChapter';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { classifyFactVisibility } from '../libs/spoilers/classifyFactVisibility';
import { selectShownTips } from '../libs/spoilers/selectShownTips';
import { FactFilterFields } from '../modules/facts/components/FactFilterFields';
import { FactList } from '../modules/facts/components/FactList';
import { TopicSectionChips } from '../modules/facts/components/TopicSectionChips';
import { filterFacts } from '../modules/facts/helpers/filterFacts';
import { groupFactsBySection } from '../modules/facts/helpers/groupFactsBySection';
import { opensByTap } from '../modules/facts/helpers/opensByTap';
import { GuideSection } from '../modules/guides/components/GuideSection';
import { nameTopic } from '../modules/reference/helpers/nameTopic';
import { findTopicPicture } from './findTopicPicture';
import { NotFoundScreen } from './NotFoundScreen';

export function TopicScreen() {
  const settings = useChosenSettings();
  return <BundleView language={settings.language}>{(bundle) => <TopicContent bundle={bundle} />}</BundleView>;
}

function TopicContent({ bundle }: { bundle: ReadyBundle }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const { topicId = '' } = useParams();
  const topic = bundle.data.topics.find((candidate) => candidate.id === topicId);
  if (!topic) {
    return <NotFoundScreen />;
  }
  const topicFacts = bundle.data.facts.filter((fact) => fact.topic === topic.id);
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
  // The frame of an ending chapter would tell as much as the title it hides.
  const isShown = classifyFactVisibility(topic, settings) === 'shown';
  const tips = selectShownTips(bundle.data.tips, new Set([topic.id]), settings);
  return (
    <>
      <ScreenHero picture={isShown ? findTopicPicture(topic, strings) : undefined} size="short">
        <ScreenTitle text={nameTopic(topic, settings, strings)} />
      </ScreenHero>
      {tips.length > 0 && (
        <Section title={strings.topicTipsTitle}>
          <TipCarousel label={strings.topicTipsTitle} items={tips} />
        </Section>
      )}
      <GuideSection bundle={bundle} guides={bundle.data.guides.filter((guide) => guide.topic === topic.id)} />
      <TopicFacts bundle={bundle} topic={topic} facts={topicFacts} />
    </>
  );
}

interface TopicFactsProps {
  bundle: ReadyBundle;
  topic: Topic;
  facts: Fact[];
}

function TopicFacts({ bundle, topic, facts }: TopicFactsProps) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const [searchParams] = useSearchParams();
  const setSearchParam = useSetSearchParam();
  const filters = {
    onlyMissable: searchParams.get(SEARCH_PARAMS.onlyMissable) === FLAG_ON,
    onlyMyChapter: searchParams.get(SEARCH_PARAMS.onlyMyChapter) === FLAG_ON,
  };
  const sections = topic.sections ?? [];
  // An address may name a section a newer guide renamed, and then the whole topic shows.
  const pickedSection = sections.find((section) => section.id === searchParams.get(SEARCH_PARAMS.section));
  const shown = filterFacts(facts, filters, settings.chapter);
  const groups = groupFactsBySection(shown, pickedSection ? [pickedSection] : sections);
  const hasChapter = readStoryChapter(settings.chapter) !== null;
  // Blaming the filters reads wrong when none is on. A chapter filter left in an address is hidden without a chapter.
  const filterIsOn = filters.onlyMissable || (filters.onlyMyChapter && hasChapter);
  const emptyText = filterIsOn ? strings.noFactsForFilters : strings.noFactsInTopic;
  return (
    <>
      {sections.length > 0 && (
        <TopicSectionChips
          sections={sections}
          pickedId={pickedSection?.id ?? null}
          onPick={(sectionId) => setSearchParam(SEARCH_PARAMS.section, sectionId)}
        />
      )}
      <FactFilterFields
        filters={filters}
        hasChapter={hasChapter}
        onChange={(filter, on) => setSearchParam(SEARCH_PARAMS[filter], on ? FLAG_ON : null)}
      />
      <LiveRegion>{groups.length === 0 ? emptyText : ''}</LiveRegion>
      {groups.map(({ section, facts: groupFacts }, index) => {
        const factsAbove = groups.slice(0, index).flatMap((group) => group.facts);
        const list = (
          <FactList
            facts={groupFacts}
            settings={settings}
            patchTitles={mapPatchTitles(bundle.data.patches)}
            sourcesFile={bundle.manifest.sources}
            guides={bundle.data.guides}
            closedBefore={factsAbove.filter((fact) => opensByTap(fact, settings)).length}
          />
        );
        return section ? (
          <Section key={section.id} title={section.title}>
            {list}
          </Section>
        ) : (
          <Fragment key={topic.id}>{list}</Fragment>
        );
      })}
    </>
  );
}
