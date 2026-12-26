import type { Chapter, Fact, Guide, GuideMark, MainFile, Mission, Tip, Topic } from '../../../libs/bundle/bundleTypes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility, type FactVisibility } from '../../../libs/spoilers/classifyFactVisibility';
import { keepShown } from '../../../libs/spoilers/keepShown';
import { selectShownTips } from '../../../libs/spoilers/selectShownTips';
import { MAX_CHAPTER_TIPS } from '../constants/chapterBlocks';
import { isStoryMission } from './isStoryMission';

export interface ChapterView {
  chapter: Chapter;
  // How much of the chapter the player may see: all of it, a stub until they reach it, or an ending stub.
  visibility: FactVisibility;
  pointOfNoReturn: Mission | null;
  // The point of no return and the story missions it runs straight into, up to the end of the chapter.
  closingMissions: Mission[];
  // What to do before the chapter ends, told by steps: guides of the chapter's topics, and those of its missions, which
  // may open a chapter earlier under a topic of their own. A guide closed by spoilers is left out, and the missions and
  // facts it covers then stand below as stubs.
  guides: Guide[];
  // Missions of the chapter that are gone once it ends, without the point of no return and those a guide covers.
  missable: Mission[];
  // Missable facts of the chapter topics, except those a guide covers or a missable mission cites: its screen shows
  // them. A fact is missable when it says so itself or when a missable mission or collectible cites it.
  missableFacts: Fact[];
  // The most urgent tips of the chapter topics, except those that only repeat the missable facts above.
  tips: Tip[];
  topics: Topic[];
  missions: Mission[];
}

// Everything the chapter screen shows, in its blocks, or null for a chapter number the bundle does not have.
export function selectChapterView(data: MainFile, chapterNumber: number, settings: AppSettings): ChapterView | null {
  const chapter = data.chapters.find((candidate) => candidate.number === chapterNumber);
  if (!chapter) {
    return null;
  }
  const missions = data.missions.filter((mission) => mission.chapter === chapter.id);
  const topics = data.topics.filter((topic) => topic.chapter === chapter.id);
  const chapterTopicIds = new Set(topics.map((topic) => topic.id));
  const pointOfNoReturn = missions.find((mission) => mission.id === chapter.point_of_no_return) ?? null;
  const guides = keepShown(
    data.guides.filter(({ topic, mark }) => chapterTopicIds.has(topic) || isMissionOf(missions, mark)),
    settings,
  );
  const guidedMissionIds = new Set(guides.flatMap((guide) => guide.covers.missions));
  const guidedFactIds = new Set(guides.flatMap((guide) => guide.covers.facts));
  const urgentMissions = missions.filter((mission) => mission.missable === true && mission !== pointOfNoReturn);
  const factIdsOfUrgentMissions = new Set(
    [pointOfNoReturn, ...urgentMissions].flatMap((mission) => mission?.facts ?? []),
  );
  const missableFacts = data.facts.filter(
    (fact) =>
      fact.missable &&
      chapterTopicIds.has(fact.topic) &&
      !factIdsOfUrgentMissions.has(fact.id) &&
      !guidedFactIds.has(fact.id),
  );
  const readableFactIds = new Set([
    ...keepShown(missableFacts, settings).map((fact) => fact.id),
    ...guides.flatMap((guide) => guide.facts),
  ]);
  const tips = selectShownTips(data.tips, chapterTopicIds, settings).filter((tip) => !isRepeatOf(tip, readableFactIds));
  return {
    chapter,
    visibility: classifyFactVisibility(chapter, settings),
    pointOfNoReturn,
    closingMissions: pointOfNoReturn
      ? missions
          .slice(missions.indexOf(pointOfNoReturn))
          .filter((mission) => isStoryMission(mission) || mission === pointOfNoReturn)
      : [],
    guides,
    missable: urgentMissions.filter((mission) => !guidedMissionIds.has(mission.id)),
    missableFacts,
    tips: tips.slice(0, MAX_CHAPTER_TIPS),
    topics,
    missions,
  };
}

function isMissionOf(missions: Mission[], mark: GuideMark): boolean {
  return mark.kind === 'mission' && missions.some((mission) => mission.id === mark.id);
}

// A tip that rests on nothing but these facts tells the player what their cards already do.
function isRepeatOf(tip: Tip, factIds: ReadonlySet<string>): boolean {
  return tip.facts.length > 0 && tip.facts.every((id) => factIds.has(id));
}
