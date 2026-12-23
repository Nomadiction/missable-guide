import { isGuideDone } from '../../../libs/progress/isGuideDone';
import type { ProgressContextValue } from '../../../libs/progress/ProgressContext';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { keepShown } from '../../../libs/spoilers/keepShown';
import type { ChapterView } from './selectChapterView';

export interface GoneCount {
  done: number;
  total: number;
}

// What the player can tick off before the chapter ends: the point of no return and spoiler facts have no tick.
export function countGoneItems(
  view: ChapterView,
  settings: AppSettings,
  marks: Pick<ProgressContextValue, 'doneFacts' | 'doneMissions'>,
): GoneCount {
  const facts = keepShown(view.missableFacts, settings);
  const doneMissionCount = view.missable.filter((mission) => marks.doneMissions.has(mission.id)).length;
  const doneFactCount = facts.filter((fact) => marks.doneFacts.has(fact.id)).length;
  const doneGuideCount = view.guides.filter((guide) => isGuideDone(guide, marks)).length;
  return {
    done: doneGuideCount + doneMissionCount + doneFactCount,
    total: view.guides.length + view.missable.length + facts.length,
  };
}
