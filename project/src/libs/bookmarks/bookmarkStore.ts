import type { KeyValueStorage } from '../storage/keyValueStorage';
import { NO_BOOKMARKS, type Bookmarks } from './bookmarkTypes';
import { BOOKMARKS_KEY } from './constants/bookmarksKey';

// A value that cannot be read as bookmarks counts as none, so a broken record never blocks the screen.
export async function readBookmarks(storage: KeyValueStorage): Promise<Bookmarks> {
  const stored = await storage.getItem(BOOKMARKS_KEY);
  if (!stored) {
    return NO_BOOKMARKS;
  }
  try {
    const value = JSON.parse(stored) as Record<string, unknown>;
    return { facts: readIds(value['facts']), missions: readIds(value['missions']) };
  } catch {
    return NO_BOOKMARKS;
  }
}

export function writeBookmarks(storage: KeyValueStorage, bookmarks: Bookmarks): Promise<void> {
  return storage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
}

function readIds(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
}
