import { useMovedBookmarks } from '../libs/bookmarks/useMovedBookmarks';
import type { Guide } from '../libs/bundle/bundleTypes';
import { BundleView, type ReadyBundle } from '../libs/bundle/BundleView';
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
import { useMovedMarks } from '../libs/progress/useMovedMarks';
import { useProgress } from '../libs/progress/useProgress';
import { buildPath } from '../libs/routing/buildPath';
import { SEARCH_PARAMS } from '../libs/routing/constants/routes';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { classifyFactVisibility } from '../libs/spoilers/classifyFactVisibility';
import { keepShown } from '../libs/spoilers/keepShown';
import { type ChapterGoals, selectChapterGoals } from '../modules/chapters/helpers/selectChapterGoals';
import { GuideList } from '../modules/guides/components/GuideList';
import { CHECKLIST_TOPIC_ID, TROPHY_TOPIC_ID } from '../modules/progress/constants/planTopics';
import { type HundredRow, selectHundredRows } from '../modules/progress/helpers/selectHundredRows';
import { selectProgressCollections } from '../modules/progress/helpers/selectProgressCollections';

const PLAN_RECORDS = ['counts', 'missions', 'facts', 'steps'] as const satisfies readonly ProgressRecord[];

// What is left to 100% and the platinum, by urgency: first what a chapter takes away, then what waits.
export function PlanScreen() {
  const strings = useStrings();
  const settings = useChosenSettings();
  return (
    <>
      <ScreenTitle text={strings.planTitle} />
      <HintText>{strings.planHint}</HintText>
      <BundleView language={settings.language}>{(bundle) => <PlanContent bundle={bundle} />}</BundleView>
    </>
  );
}

function PlanContent({ bundle: { data, manifest } }: { bundle: ReadyBundle }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  const progress = useProgress();
  useMovedMarks(manifest.replacements);
  useMovedBookmarks(manifest.replacements);
  const status = combineStatus(progress.statuses, PLAN_RECORDS);
  if (status === 'loading') {
    return <ScreenSkeleton label={strings.loadingProgress} />;
  }
  if (status === 'failed') {
    return <ProgressReadNotice records={PLAN_RECORDS} />;
  }
  const goals = selectChapterGoals(data, settings, progress);
  const { categories } = selectProgressCollections(data, settings);
  const rows = selectHundredRows(categories, progress.counts);
  const trophyGuides = keepShown(
    data.guides.filter(({ topic }) => topic === TROPHY_TOPIC_ID),
    settings,
  );
  return (
    <>
      <Section title={strings.planChaptersTitle}>
        <ChapterGoalRows goals={goals} />
      </Section>
      {rows.length > 0 && <CollectionGoals rows={rows} />}
      <TrophyGoals guides={trophyGuides.filter((guide) => !isGuideDone(guide, progress))} missions={data.missions} />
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
function ChapterGoalRows({ goals }: { goals: ChapterGoals[] }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  return (
    <RowList label={strings.planChaptersTitle}>
      {goals.map(
        ({ chapter, count }) =>
          count && (
            <LinkRow
              key={chapter.id}
              to={buildPath('chapter', { chapterNumber: String(chapter.number) })}
              title={
                classifyFactVisibility(chapter, settings) === 'shown' ? chapter.title : strings.chapter(chapter.number)
              }
              meta={count.done === count.total ? strings.planAllDone : strings.planLeft(count.total - count.done)}
              share={count.total === 0 ? 1 : count.done / count.total}
            />
          ),
      )}
      {goals.some(({ count }) => !count) && <TextRow>{strings.planChaptersLater}</TextRow>}
    </RowList>
  );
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

function TrophyGoals({ guides, missions }: { guides: Guide[]; missions: ReadyBundle['data']['missions'] }) {
  const strings = useStrings();
  const settings = useChosenSettings();
  return (
    guides.length > 0 && (
      <Section title={strings.planTrophiesTitle}>
        <GuideList label={strings.planTrophiesTitle} guides={guides} missions={missions} settings={settings} />
      </Section>
    )
  );
}
