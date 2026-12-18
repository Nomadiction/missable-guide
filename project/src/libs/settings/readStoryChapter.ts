import { BEFORE_STORY } from '../bundle/constants/chapters';
import type { PlayerChapter } from './settingsTypes';

// The chapter the player is in, or null before the story and after it, where "my chapter" means nothing.
export function readStoryChapter(chapter: PlayerChapter): number | null {
  return typeof chapter === 'number' && chapter > BEFORE_STORY ? chapter : null;
}
