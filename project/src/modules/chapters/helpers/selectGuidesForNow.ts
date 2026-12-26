import type { Guide, MainFile } from '../../../libs/bundle/bundleTypes';
import { isGuideDone } from '../../../libs/progress/isGuideDone';
import type { ProgressContextValue } from '../../../libs/progress/ProgressContext';
import { STORY_DONE } from '../../../libs/settings/constants/storyDone';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { keepShown } from '../../../libs/spoilers/keepShown';
import { isGuideInReach } from './isGuideInReach';
import { selectChapterView } from './selectChapterView';

// Enough for an evening to choose from, few enough to read at a glance.
const MAX_GUIDES_FOR_NOW = 5;

type Marks = Pick<ProgressContextValue, 'doneFacts' | 'doneMissions' | 'stepMasks'>;

// What the player can do right now, of the whole guide: first what is started, then what ends with a mission, then the
// newest chapters. Past the point of no return there is nothing but the missions that end the chapter.
export function selectGuidesForNow(data: MainFile, settings: AppSettings, marks: Marks): Guide[] {
  const playerChapter = settings.chapter === STORY_DONE ? Infinity : settings.chapter;
  const view = selectChapterView(data, playerChapter, settings);
  if (view?.pointOfNoReturn && marks.doneMissions.has(view.pointOfNoReturn.id)) {
    return [];
  }
  const closingIds = new Set(view?.closingMissions.map(({ id }) => id));
  const pastChapterIds = new Set(data.chapters.filter(({ number }) => number < playerChapter).map(({ id }) => id));
  const pastIds = new Set(
    data.missions
      .filter(({ id, chapter }) => marks.doneMissions.has(id) || pastChapterIds.has(chapter))
      .map(({ id }) => id),
  );
  const goneMarkIds = selectGoneMarkIds(data, pastChapterIds);
  const isStarted = ({ id }: Guide) => (marks.stepMasks[id] ?? 0) > 0;
  const rank = (guide: Guide) => (isStarted(guide) ? 0 : guide.when?.before ? 1 : 2);
  return keepShown(data.guides, settings)
    .filter(
      (guide) =>
        // A player who asked to see every chapter has not reached them all.
        guide.chapter_min <= playerChapter &&
        !isGuideDone(guide, marks) &&
        !goneMarkIds.has(guide.mark.id) &&
        isGuideInReach(guide, {
          isMissionPast: (missionId) => pastIds.has(missionId),
          isMissionClosing: (missionId) => closingIds.has(missionId),
          isStarted: isStarted(guide),
        }),
    )
    .sort((one, other) => rank(one) - rank(other) || other.chapter_min - one.chapter_min)
    .slice(0, MAX_GUIDES_FOR_NOW);
}

// The missable facts and missions of the chapters behind the player. A guide may name no mission that ends its chance,
// since the sources know only that it goes with the chapter.
function selectGoneMarkIds({ topics, facts, missions }: MainFile, pastChapterIds: ReadonlySet<string>): Set<string> {
  const chapterOfTopic = new Map(topics.map(({ id, chapter }) => [id, chapter]));
  const isPast = (chapterId: string | undefined) => chapterId !== undefined && pastChapterIds.has(chapterId);
  return new Set([
    ...facts.filter(({ missable, topic }) => missable && isPast(chapterOfTopic.get(topic))).map(({ id }) => id),
    ...missions.filter(({ missable, chapter }) => missable === true && isPast(chapter)).map(({ id }) => id),
  ]);
}
