import type { MainFile, Mission } from '../libs/bundle/bundleTypes';
import { combineStatus } from '../libs/progress/combineStatus';
import { useProgress } from '../libs/progress/useProgress';
import { useChosenSettings } from '../libs/settings/useChosenSettings';
import { countGoneItems } from '../modules/chapters/helpers/countGoneItems';
import { isChapterBehind } from '../modules/chapters/helpers/isChapterBehind';
import { selectChapterView } from '../modules/chapters/helpers/selectChapterView';

export interface ClosingWarning {
  chapterNumber: number;
  // What is not ticked yet and is out of reach once this mission starts.
  leftCount: number;
}

// What a player loses by starting this mission, or null when it is no point of no return or lies behind them.
export function useClosingWarning(mission: Mission, data: MainFile): ClosingWarning | null {
  const settings = useChosenSettings();
  const progress = useProgress();
  const chapter = data.chapters.find((candidate) => candidate.point_of_no_return === mission.id);
  const view = chapter && selectChapterView(data, chapter.number, settings);
  if (
    !view ||
    combineStatus(progress.statuses, ['missions', 'facts']) !== 'ready' ||
    isChapterBehind(view, settings, progress)
  ) {
    return null;
  }
  const { done, total, ahead } = countGoneItems(view, settings, progress);
  return { chapterNumber: view.chapter.number, leftCount: total - done - ahead };
}
