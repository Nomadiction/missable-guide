import type { BundleLanguage } from '../bundle/bundleTypes';
import type { STORY_DONE } from './constants/storyDone';
import type { TEXT_SIZES } from './constants/textSizes';

// A chapter number, BEFORE_STORY for a player who has not started, or STORY_DONE.
export type PlayerChapter = number | typeof STORY_DONE;

export type SpoilerMode = 'my-chapter' | 'all';

export type TextSize = (typeof TEXT_SIZES)[number];

export interface AppSettings {
  language: BundleLanguage;
  chapter: PlayerChapter;
  spoilerMode: SpoilerMode;
  // Missing in answers stored before the app could change it, which means the normal one.
  textSize?: TextSize;
}
