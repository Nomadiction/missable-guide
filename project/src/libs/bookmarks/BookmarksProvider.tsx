import { useCallback, useMemo, type ReactNode } from 'react';

import type { IdReplacement } from '../bundle/bundleTypes';
import { applyMarkReplacements } from '../progress/applyMarkReplacements';
import { MISSION_KIND } from '../progress/constants/replacementKinds';
import { useStoredRecord } from '../storage/useStoredRecord';
import type { KeyValueStorage } from '../storage/keyValueStorage';
import { readBookmarks, writeBookmarks } from './bookmarkStore';
import { NO_BOOKMARKS, type BookmarkKind, type Bookmarks } from './bookmarkTypes';
import { BookmarksContext, type BookmarksContextValue } from './BookmarksContext';
import { CLOUD_VALUE_LIMIT } from '../telegram/constants/cloudStorage';

export function BookmarksProvider({ storage, children }: { storage: KeyValueStorage; children: ReactNode }) {
  const record = useStoredRecord(storage, readBookmarks, writeBookmarks, NO_BOOKMARKS);
  const { status, value, latest, store } = record;

  // Every change goes through here: saving before the read would overwrite bookmarks that could not be read.
  const save = useCallback(
    (next: Bookmarks): boolean => {
      if (status !== 'ready') {
        return false;
      }
      void store(next).catch(() => undefined);
      return true;
    },
    [status, store],
  );

  const toggleBookmark = useCallback(
    (kind: BookmarkKind, id: string): boolean => {
      const current = latest.current;
      const ids = current[kind].includes(id) ? current[kind].filter((other) => other !== id) : [...current[kind], id];
      const next = { ...current, [kind]: ids };
      return JSON.stringify(next).length <= CLOUD_VALUE_LIMIT && save(next);
    },
    [latest, save],
  );

  const forgetBookmarks = useCallback(
    (gone: Bookmarks) => {
      const current = latest.current;
      save({
        facts: current.facts.filter((id) => !gone.facts.includes(id)),
        missions: current.missions.filter((id) => !gone.missions.includes(id)),
      });
    },
    [latest, save],
  );

  const moveBookmarks = useCallback(
    (replacements: IdReplacement[]) => {
      const current = latest.current;
      const missions = applyMarkReplacements(current.missions, MISSION_KIND, replacements);
      if (missions !== current.missions) {
        save({ ...current, missions });
      }
    },
    [latest, save],
  );

  const contextValue = useMemo<BookmarksContextValue>(
    () => ({
      status,
      bookmarks: value,
      saveFailed: record.saveFailed,
      changedElsewhere: record.changedElsewhere,
      dismissChangedElsewhere: record.dismissChangedElsewhere,
      isBookmarked: (kind, id) => value[kind].includes(id),
      toggleBookmark,
      forgetBookmarks,
      moveBookmarks,
      retrySave: record.resave,
      retry: record.retry,
    }),
    [
      status,
      value,
      record.saveFailed,
      record.changedElsewhere,
      record.dismissChangedElsewhere,
      record.resave,
      record.retry,
      toggleBookmark,
      forgetBookmarks,
      moveBookmarks,
    ],
  );
  return <BookmarksContext value={contextValue}>{children}</BookmarksContext>;
}
