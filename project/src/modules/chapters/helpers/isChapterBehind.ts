import type { ProgressContextValue } from '../../../libs/progress/ProgressContext';
import { STORY_DONE } from '../../../libs/settings/constants/storyDone';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import type { ChapterView } from './selectChapterView';

// Whether what the chapter takes away is out of reach: the player is in a later chapter, or its point of no return is
// ticked.
export function isChapterBehind(
  { chapter, pointOfNoReturn }: ChapterView,
  settings: AppSettings,
  { doneMissions }: Pick<ProgressContextValue, 'doneMissions'>,
): boolean {
  return (
    settings.chapter === STORY_DONE ||
    chapter.number < settings.chapter ||
    (pointOfNoReturn !== null && doneMissions.has(pointOfNoReturn.id))
  );
}
