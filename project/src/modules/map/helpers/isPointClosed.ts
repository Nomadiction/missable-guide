import type { Chapter, Location } from '../../../libs/bundle/bundleTypes';
import { STORY_DONE } from '../../../libs/settings/constants/storyDone';
import type { AppSettings } from '../../../libs/settings/settingsTypes';

// Whether the point went away with a chapter the player has left, so a route need not lead there.
export function isPointClosed(
  { available_until: lastChapterId }: Pick<Location, 'available_until'>,
  chapters: readonly Chapter[],
  { chapter }: Pick<AppSettings, 'chapter'>,
): boolean {
  const lastChapter = chapters.find(({ id }) => id === lastChapterId);
  return lastChapter !== undefined && (chapter === STORY_DONE || chapter > lastChapter.number);
}
