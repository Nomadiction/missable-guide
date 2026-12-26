import type { Chapter, MainFile } from '../../../libs/bundle/bundleTypes';
import type { ProgressContextValue } from '../../../libs/progress/ProgressContext';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { isChapterOpen } from '../../../libs/spoilers/classifyFactVisibility';
import { countGoneItems, type GoneCount } from './countGoneItems';
import { isChapterBehind } from './isChapterBehind';
import { selectChapterView } from './selectChapterView';

export interface ChapterGoals {
  chapter: Chapter;
  // What the chapter takes away with it. None for a chapter the player has not reached, whose very count would tell
  // of it.
  count: GoneCount | null;
  // What is not done there is most likely gone.
  isPast: boolean;
}

// Every chapter with how much of what ends with it is done, for the plan of the whole game: from the one the player is
// in on, then the past ones.
export function selectChapterGoals(
  data: MainFile,
  settings: AppSettings,
  marks: Pick<ProgressContextValue, 'doneFacts' | 'doneMissions'>,
): ChapterGoals[] {
  const goals = data.chapters.map((chapter) => {
    const view = selectChapterView(data, chapter.number, settings);
    // The chapter of an ending is closed whatever chapter the player is in, so its own visibility would not tell.
    const isReached = view !== null && isChapterOpen(chapter.chapter_min, settings);
    const isPast = view !== null && isChapterBehind(view, settings, marks);
    return { chapter, count: isReached ? countGoneItems(view, settings, marks) : null, isPast };
  });
  return [...goals.filter(({ isPast }) => !isPast), ...goals.filter(({ isPast }) => isPast)];
}
