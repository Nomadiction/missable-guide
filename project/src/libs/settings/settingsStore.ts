import type { KeyValueStorage } from '../storage/keyValueStorage';
import { type AppSettings } from './settingsTypes';
import { SETTINGS_KEY } from './constants/settingsKey';
import { STORY_DONE } from './constants/storyDone';
import { TEXT_SIZES } from './constants/textSizes';

const LANGUAGES = ['ru', 'en'];
const SPOILER_MODES = ['my-chapter', 'all'];

export async function readSettings(storage: KeyValueStorage): Promise<AppSettings | null> {
  const stored = await storage.getItem(SETTINGS_KEY);
  if (!stored) {
    return null;
  }
  try {
    return parseSettings(JSON.parse(stored));
  } catch {
    return null;
  }
}

// CloudStorage keeps an empty value as "no record", so the next launch asks the first questions again.
export function clearSettings(storage: KeyValueStorage): Promise<void> {
  return storage.setItem(SETTINGS_KEY, '');
}

export function writeSettings(storage: KeyValueStorage, settings: AppSettings): Promise<void> {
  return storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function parseSettings(value: unknown): AppSettings | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const { language, chapter, spoilerMode } = value as Record<string, unknown>;
  const isChapter =
    chapter === STORY_DONE || (typeof chapter === 'number' && Number.isInteger(chapter) && chapter >= 0);
  if (!LANGUAGES.includes(String(language)) || !SPOILER_MODES.includes(String(spoilerMode)) || !isChapter) {
    return null;
  }
  const { textSize, ...answers } = value as AppSettings;
  // A size this build does not know falls back to the normal one, since it is no reason to ask the questions again.
  return textSize && TEXT_SIZES.includes(textSize) ? { ...answers, textSize } : answers;
}
