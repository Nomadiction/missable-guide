import type { SpoilerLevel } from '../bundle/bundleTypes';
import { type AppSettings } from '../settings/settingsTypes';
import { STORY_DONE } from '../settings/constants/storyDone';

// Levels 0 and 1 never spoil. Level 3 (endings, fates) stays closed until tapped, whatever the mode.
const ALWAYS_SHOWN_UP_TO = 1;
const ENDING_LEVEL = 3;

export type FactVisibility = 'shown' | 'until-chapter' | 'ending';

export interface SpoilerFields {
  spoiler: SpoilerLevel;
  chapter_min: number;
}

// The rule of docs/design/01-screens.md, section "Спойлеры", applied the same way on every screen.
export function classifyFactVisibility(
  fact: SpoilerFields,
  settings: Pick<AppSettings, 'chapter' | 'spoilerMode'>,
): FactVisibility {
  if (fact.spoiler <= ALWAYS_SHOWN_UP_TO) {
    return 'shown';
  }
  if (fact.spoiler >= ENDING_LEVEL) {
    return 'ending';
  }
  return isChapterOpen(fact.chapter_min, settings) ? 'shown' : 'until-chapter';
}

// Whether the player has reached the chapter or asked to see everything.
export function isChapterOpen(number: number, settings: Pick<AppSettings, 'chapter' | 'spoilerMode'>): boolean {
  return settings.spoilerMode === 'all' || settings.chapter === STORY_DONE || number <= settings.chapter;
}
