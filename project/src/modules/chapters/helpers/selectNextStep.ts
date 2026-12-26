import type { Chapter, Guide, GuideStep, Mission } from '../../../libs/bundle/bundleTypes';
import { isGuideDone } from '../../../libs/progress/isGuideDone';
import type { ProgressContextValue } from '../../../libs/progress/ProgressContext';
import { hasStep } from '../../../libs/progress/stepMask';
import { isGuideInReach } from './isGuideInReach';
import { isStoryMission } from './isStoryMission';
import type { ChapterView } from './selectChapterView';

export type NextStep =
  // The first step not ticked yet, with its place in the list, since the number it is stored under may skip.
  | { kind: 'guide'; guide: Guide; step: GuideStep; position: number; doneCount: number }
  | { kind: 'mission'; mission: Mission; reason: 'missable' | 'last' | 'story' }
  // The chapter is behind the player. No chapter left means the story is.
  | { kind: 'chapter-over'; nextNumber: number | null };

type GuideStepNext = Extract<NextStep, { kind: 'guide' }>;

type Marks = Pick<ProgressContextValue, 'doneFacts' | 'doneMissions' | 'stepMasks'>;

// The one thing to do now: what the player started, then what the chapter takes away with it, then the story. Past the
// point of no return only the missions that end the chapter are left, with what is done inside them.
export function selectNextStep(view: ChapterView, chapters: Chapter[], marks: Marks): NextStep {
  const { pointOfNoReturn, closingMissions } = view;
  const isLeft = (mission: Mission) => !marks.doneMissions.has(mission.id);
  const lastMission = closingMissions.at(-1);
  const chapterOver: NextStep = { kind: 'chapter-over', nextNumber: findNextNumber(view.chapter, chapters) };
  if (lastMission && !isLeft(lastMission)) {
    return chapterOver;
  }
  if (!pointOfNoReturn || isLeft(pointOfNoReturn)) {
    const step = selectBeforeClosing(view, marks);
    if (step) {
      return step;
    }
  }
  const mission = closingMissions.find(isLeft);
  if (!mission) {
    return chapterOver;
  }
  return selectMissionStep(mission, view, marks);
}

// What there is to do before the chapter starts to close: what can be done now, then the missions in their order.
function selectBeforeClosing(view: ChapterView, marks: Marks): NextStep | null {
  const isLeft = (mission: Mission) => !marks.doneMissions.has(mission.id);
  const inReach = view.guides.filter((guide) =>
    isGuideInReach(guide, {
      isMissionPast: (missionId) => marks.doneMissions.has(missionId),
      isMissionClosing: (missionId) => view.closingMissions.some(({ id }) => id === missionId),
      isStarted: (marks.stepMasks[guide.id] ?? 0) > 0,
    }),
  );
  // One with a deadline comes first: a guide that waits for a chance of its own must not hold it back.
  const guideStep = findOpenGuideStep(
    [...inReach.filter(({ when }) => when?.before), ...inReach.filter(({ when }) => !when?.before)],
    marks,
  );
  if (guideStep) {
    return guideStep;
  }
  const missable = view.missable.find(isLeft);
  if (missable) {
    return selectMissionStep(missable, view, marks);
  }
  // A side chain may run into the next chapter, so waiting for its end would keep the player from the story.
  const mission = view.missions.find(
    (candidate) => isStoryMission(candidate) && isLeft(candidate) && !view.closingMissions.includes(candidate),
  );
  return mission ? selectMissionStep(mission, view, marks) : null;
}

// The mission to go to, or the guide of what must not be missed inside it.
function selectMissionStep(mission: Mission, view: ChapterView, marks: Marks): NextStep {
  const guideStep = findOpenGuideStep(
    view.guides.filter((guide) => guide.when?.during === mission.id),
    marks,
  );
  if (guideStep) {
    return guideStep;
  }
  if (mission === view.pointOfNoReturn) {
    return { kind: 'mission', mission, reason: 'last' };
  }
  return { kind: 'mission', mission, reason: view.missable.includes(mission) ? 'missable' : 'story' };
}

// The first step still to do of these guides, from one the player started if there is one.
function findOpenGuideStep(guides: Guide[], marks: Marks): GuideStepNext | null {
  const steps = guides
    .filter((guide) => !isGuideDone(guide, marks))
    .flatMap((guide) => findFirstOpenStep(guide, marks.stepMasks[guide.id] ?? 0) ?? []);
  return steps.find(({ doneCount }) => doneCount > 0) ?? steps[0] ?? null;
}

function findNextNumber(chapter: Chapter, chapters: Chapter[]): number | null {
  const later = chapters.map(({ number }) => number).filter((number) => number > chapter.number);
  return later.length > 0 ? Math.min(...later) : null;
}

function findFirstOpenStep(guide: Guide, mask: number): GuideStepNext | null {
  const index = guide.steps.findIndex((step) => !hasStep(mask, step.n));
  const step = guide.steps[index];
  const doneCount = guide.steps.filter(({ n }) => hasStep(mask, n)).length;
  return step ? { kind: 'guide', guide, step, position: index + 1, doneCount } : null;
}
