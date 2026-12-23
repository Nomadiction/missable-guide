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
  doneMissions: ReadonlySet<string>,
  doneFacts: ReadonlySet<string>,
): GoneCount {
  const facts = keepShown(view.missableFacts, settings);
  const doneMissionCount = view.missable.filter((mission) => doneMissions.has(mission.id)).length;
  const doneFactCount = facts.filter((fact) => doneFacts.has(fact.id)).length;
  return { done: doneMissionCount + doneFactCount, total: view.missable.length + facts.length };
}
