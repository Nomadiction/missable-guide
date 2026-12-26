import { useState } from 'react';

import type { Guide, MainFile, Mission } from '../libs/bundle/bundleTypes';
import { BundleView, type ReadyBundle } from '../libs/bundle/BundleView';
import type { Strings } from '../libs/i18n/constants/strings';
import { useStrings } from '../libs/i18n/useStrings';
import { HintText } from '../libs/kit/HintText';
import { LinkRow } from '../libs/kit/LinkRow';
import { RowList } from '../libs/kit/RowList';
import { ScreenSkeleton } from '../libs/kit/ScreenSkeleton';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { Section } from '../libs/kit/Section';
import { TextRow } from '../libs/kit/TextRow';
import { combineStatus } from '../libs/progress/combineStatus';
import type { ProgressRecord } from '../libs/progress/progressTypes';
import { isGuideDone } from '../libs/progress/isGuideDone';
import { ProgressReadNotice } from '../libs/progress/ProgressReadNotice';
import { useProgress } from '../libs/progress/useProgress';
import { useMovedIds } from '../libs/replacements/useMovedIds';
import { buildPath } from '../libs/routing/buildPath';
import { SEARCH_PARAMS } from '../libs/routing/constants/routes';
import { STORY_DONE } from '../libs/settings/constants/storyDone';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { classifyFactVisibility } from '../libs/spoilers/classifyFactVisibility';
import { keepShown } from '../libs/spoilers/keepShown';
import type { GoneCount } from '../modules/chapters/helpers/countGoneItems';
import { selectGuidesForNow } from '../modules/chapters/helpers/selectGuidesForNow';
import { type ChapterGoals, selectChapterGoals } from '../modules/chapters/helpers/selectChapterGoals';
import { GuideList } from '../modules/guides/components/GuideList';
import { CHECKLIST_TOPIC_ID } from '../modules/progress/constants/planTopics';
import { type HundredRow, selectHundredRows } from '../modules/progress/helpers/selectHundredRows';
import { selectProgressCollections } from '../modules/progress/helpers/selectProgressCollections';
import { selectTrophyGuides } from '../modules/progress/helpers/selectTrophyGuides';

const PLAN_RECORDS = ['counts', 'missions', 'facts', 'steps'] as const satisfies readonly ProgressRecord[];

// What is left to 100% and the platinum: first what can be done at once, then what a chapter takes away, then what
// waits.
export function PlanScreen() {
  const strings = useStrings();
  const settings = useChosenSettings();
  return (
    <>
      <ScreenTitle text={strings.planTitle} />
      <BundleView language={settings.language}>{(bundle) => <PlanContent bundle={bundle} />}</BundleView>
    </>
  );
}

function PlanContent({ bundle: { data, manifest } }: { bundle: ReadyBundle }) {
  const strings = useStrings();
  const progress = useProgress();
  useMovedIds(manifest.replacements);
  const status = combineStatus(progress.statuses, PLAN_RECORDS);
  if (status === 'loading') {
    return <ScreenSkeleton label={strings.loadingProgress} />;
  }
  if (status === 'failed') {
    return <ProgressReadNotice records={PLAN_RECORDS} />;
  }
  return <PlanSections data={data} />;
}

function PlanSections({ data }: { data: MainFile }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const progress = useProgress();
  const goals = selectChapterGoals(data, settings, progress);
  const { categories } = selectProgressCollections(data, settings);
  const rows = selectHundredRows(categories, progress.counts);
  // Chosen once for a visit: a ticked card stays where it is, so the next one does not slide under the finger and the
  // tick can be taken back.
  const [guidesForNow] = useState(() => selectGuidesForNow(data, settings, progress));
  // One card does not stand twice on the screen.
  const [trophyGuides] = useState(() =>
    keepShown(selectTrophyGuides(data), settings).filter(
      (guide) => !isGuideDone(guide, progress) && !guidesForNow.includes(guide),
    ),
  );
  // With every chapter behind there is nothing left to be in time for, so what can still be done stands first.
  const isStoryOver = settings.chapter === STORY_DONE;
  const goalsLeftBehind = goals.filter(({ count }) => count && count.done < count.total);
  return (
    <>
      <HintText>
        {isStoryOver ? strings.planHintAfterStory(guidesForNow.length) : strings.planHint(guidesForNow.length)}
      </HintText>
      <GuideGoals title={strings.planNowTitle} guides={guidesForNow} missions={data.missions} />
      {!isStoryOver && <ChapterGoalsSection title={strings.planChaptersTitle} goals={goals} />}
      {rows.length > 0 && <CollectionGoals rows={rows} />}
      <GuideGoals title={strings.planTrophiesTitle} guides={trophyGuides} missions={data.missions} />
      {isStoryOver && goalsLeftBehind.length > 0 && (
        <ChapterGoalsSection title={strings.planChaptersMissedTitle} goals={goalsLeftBehind} />
      )}
      <RowList label={strings.planMoreTitle}>
        {data.topics.some(({ id }) => id === CHECKLIST_TOPIC_ID) && (
          <LinkRow to={buildPath('topic', { topicId: CHECKLIST_TOPIC_ID })} title={strings.planChecklist} />
        )}
        <LinkRow to={buildPath('trophies')} title={strings.planAllTrophies} />
      </RowList>
    </>
  );
}

// The chapters the player has reached. The rest wait behind one line, which tells nothing of them.
function ChapterGoalsSection({ title, goals }: { title: string; goals: ChapterGoals[] }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  return (
    <Section title={title}>
      <RowList label={title}>
        {goals.map(
          ({ chapter, count, isPast }) =>
            count && (
              <LinkRow
                key={chapter.id}
                to={buildPath('chapter', { chapterNumber: String(chapter.number) })}
                title={
                  classifyFactVisibility(chapter, settings) === 'shown'
                    ? chapter.title
                    : strings.chapter(chapter.number)
                }
                meta={describeGoal(count, isPast, strings)}
                share={count.total === 0 ? 1 : count.done / count.total}
              />
            ),
        )}
        {goals.some(({ count }) => !count) && <TextRow>{strings.planChaptersLater}</TextRow>}
      </RowList>
    </Section>
  );
}

function describeGoal({ done, total, ahead }: GoneCount, isPast: boolean, strings: Strings): string {
  if (done === total) {
    return strings.planAllDone;
  }
  const goneCount = total - done - ahead;
  return isPast && goneCount > 0 ? strings.planNotDone(goneCount) : strings.planLeft(total - done);
}

// Only what is not finished: a finished one leaves the list, and the hint says how many did.
function CollectionGoals({ rows }: { rows: HundredRow[] }) {
  const strings = useStrings();
  const left = rows.filter(({ have, target }) => have < target);
  return (
    <Section title={strings.planCollectionsTitle}>
      {left.length > 0 && (
        <RowList label={strings.planCollectionsTitle}>
          {left.map(({ category, unit, have, target }) => (
            <LinkRow
              key={category.id}
              to={buildPath('progress', {}, { [SEARCH_PARAMS.openCollection]: category.id })}
              title={category.title}
              meta={unit === 'sets' ? strings.planSetsLeft(target - have) : strings.planLeft(target - have)}
              share={have / target}
            />
          ))}
        </RowList>
      )}
      {left.length < rows.length && (
        <HintText>{strings.planCollectionsDone(rows.length - left.length, rows.length)}</HintText>
      )}
    </Section>
  );
}

interface GuideGoalsProps {
  title: string;
  guides: Guide[];
  missions: Mission[];
}

function GuideGoals({ title, guides, missions }: GuideGoalsProps) {
  const settings = useChosenSettings();
  return (
    guides.length > 0 && (
      <Section title={title}>
        <GuideList label={title} guides={guides} missions={missions} settings={settings} />
      </Section>
    )
  );
}
