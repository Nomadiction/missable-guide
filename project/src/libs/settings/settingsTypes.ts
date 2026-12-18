import type { BundleLanguage } from '../bundle/bundleTypes';
import type { STORY_DONE } from './constants/storyDone';

// A chapter number, BEFORE_STORY for a player who has not started, or STORY_DONE.
export type PlayerChapter = number | typeof STORY_DONE;

export type SpoilerMode = 'my-chapter' | 'all';

export interface AppSettings {
  language: BundleLanguage;
  chapter: PlayerChapter;
  spoilerMode: SpoilerMode;
}
