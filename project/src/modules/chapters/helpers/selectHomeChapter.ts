import { BEFORE_STORY } from '../../../libs/bundle/constants/chapters';
import type { PlayerChapter } from '../../../libs/settings/settingsTypes';

// The chapter the home screen opens on, or null before and after the story, when the home screen offers what the
// player needs then: a closed chapter 1 would show a player who has not started nothing but a lock.
export function selectHomeChapter(chapter: PlayerChapter): number | null {
  return typeof chapter === 'number' && chapter !== BEFORE_STORY ? chapter : null;
}
