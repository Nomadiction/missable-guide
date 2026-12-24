import type { Chapter, Guide, GuideStep, Mission } from '../../../libs/bundle/bundleTypes';
import { isGuideDone } from '../../../libs/progress/isGuideDone';
import type { ProgressContextValue } from '../../../libs/progress/ProgressContext';
import { hasStep } from '../../../libs/progress/stepMask';
import type { ChapterView } from './selectChapterView';

export type NextStep =
  // The first step not ticked yet, with its place in the list, since the number it is stored under may skip.
  | { kind: 'guide'; guide: Guide; step: GuideStep; position: number; doneCount: number }
  | { kind: 'mission'; mission: Mission; reason: 'missable' | 'last' | 'story' }
  // The chapter is behind the player. No chapter left means the story is.
  | { kind: 'chapter-over'; nextNumber: number | null };

type Marks = Pick<ProgressContextValue, 'doneFacts' | 'doneMissions' | 'stepMasks'>;

// The one thing to do now: what the player started, then what the chapter takes away with it, then the story.
export function selectNextStep(view: ChapterView, chapters: Chapter[], marks: Marks): NextStep {
  if (isChapterOver(view, marks.doneMissions)) {
    return { kind: 'chapter-over', nextNumber: findNextNumber(view.chapter, chapters) };
  }
  const openGuides = view.guides
    .filter((guide) => !isGuideDone(guide, marks))
    .flatMap((guide) => findFirstOpenStep(guide, marks.stepMasks[guide.id] ?? 0) ?? []);
  const guideStep = openGuides.find(({ doneCount }) => doneCount > 0) ?? openGuides[0];
  if (guideStep) {
    return guideStep;
  }
  const isLeft = (mission: Mission) => !marks.doneMissions.has(mission.id);
  const missable = view.missable.find(isLeft);
  if (missable) {
    return { kind: 'mission', mission: missable, reason: 'missable' };
  }
  const nextMission = view.missions.find((mission) => isLeft(mission) && mission !== view.pointOfNoReturn);
  // A chapter with every mission done is over, so with no other mission left the last one is.
  const mission = nextMission ?? view.pointOfNoReturn;
  return mission
    ? { kind: 'mission', mission, reason: mission === view.pointOfNoReturn ? 'last' : 'story' }
    : { kind: 'chapter-over', nextNumber: findNextNumber(view.chapter, chapters) };
}

// The point of no return ends the chapter whatever else is ticked, as a player rarely ticks every mission.
function isChapterOver({ missions, pointOfNoReturn }: ChapterView, doneMissions: ReadonlySet<string>): boolean {
  return pointOfNoReturn
    ? doneMissions.has(pointOfNoReturn.id)
    : missions.length > 0 && missions.every(({ id }) => doneMissions.has(id));
}

function findNextNumber(chapter: Chapter, chapters: Chapter[]): number | null {
  const later = chapters.map(({ number }) => number).filter((number) => number > chapter.number);
  return later.length > 0 ? Math.min(...later) : null;
}

function findFirstOpenStep(guide: Guide, mask: number): Extract<NextStep, { kind: 'guide' }> | null {
  const index = guide.steps.findIndex((step) => !hasStep(mask, step.n));
  const step = guide.steps[index];
  const doneCount = guide.steps.filter(({ n }) => hasStep(mask, n)).length;
  return step ? { kind: 'guide', guide, step, position: index + 1, doneCount } : null;
}
