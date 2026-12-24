import type { Chapter, MainFile } from '../../../libs/bundle/bundleTypes';
import type { ProgressContextValue } from '../../../libs/progress/ProgressContext';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { isChapterOpen } from '../../../libs/spoilers/classifyFactVisibility';
import { countGoneItems, type GoneCount } from './countGoneItems';
import { selectChapterView } from './selectChapterView';

export interface ChapterGoals {
  chapter: Chapter;
  // What the chapter takes away with it. None for a chapter the player has not reached, whose very count would tell
  // of it.
  count: GoneCount | null;
}

// Every chapter with how much of what ends with it is done, for the plan of the whole game.
export function selectChapterGoals(
  data: MainFile,
  settings: AppSettings,
  marks: Pick<ProgressContextValue, 'doneFacts' | 'doneMissions'>,
): ChapterGoals[] {
  return data.chapters.map((chapter) => {
    const view = selectChapterView(data, chapter.number, settings);
    // The chapter of an ending is closed whatever chapter the player is in, so its own visibility would not tell.
    const isReached = view !== null && isChapterOpen(chapter.chapter_min, settings);
    return { chapter, count: isReached ? countGoneItems(view, settings, marks) : null };
  });
}
