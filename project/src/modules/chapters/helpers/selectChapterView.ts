import type { Chapter, Fact, MainFile, Mission, Tip, Topic } from '../../../libs/bundle/bundleTypes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility, type FactVisibility } from '../../../libs/spoilers/classifyFactVisibility';
import { MAX_CHAPTER_TIPS } from '../constants/chapterBlocks';

export interface ChapterView {
  chapter: Chapter;
  // How much of the chapter the player may see: all of it, a stub until they reach it, or an ending stub.
  visibility: FactVisibility;
  pointOfNoReturn: Mission | null;
  // Missions of the chapter that are gone once it ends, the point of no return left out.
  missable: Mission[];
  // Missable facts of the chapter topics, except those the missions above already bring: a fact is missable when it
  // says so itself or when a missable mission or collectible cites it.
  missableFacts: Fact[];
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
  const missable = missions.filter((mission) => mission.missable === true && mission !== pointOfNoReturn);
  const factIdsOfUrgentMissions = new Set([pointOfNoReturn, ...missable].flatMap((mission) => mission?.facts ?? []));
  return {
    chapter,
    visibility: classifyFactVisibility(chapter, settings),
    pointOfNoReturn,
    missable,
    missableFacts: data.facts.filter(
      (fact) => fact.missable && chapterTopicIds.has(fact.topic) && !factIdsOfUrgentMissions.has(fact.id),
    ),
    // A tip is judged by its own level, so a tip that spoils nothing shows even under an ending topic.
    tips: data.tips
      .filter((tip) => chapterTopicIds.has(tip.topic) && classifyFactVisibility(tip, settings) === 'shown')
      .sort((first, second) => first.priority - second.priority)
      .slice(0, MAX_CHAPTER_TIPS),
    topics,
    missions,
  };
}
