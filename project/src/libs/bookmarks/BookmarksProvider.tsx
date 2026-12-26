import { useCallback, useMemo, type ReactNode } from 'react';

import type { IdReplacement } from '../bundle/bundleTypes';
import { applyMarkReplacements } from '../progress/applyMarkReplacements';
import { FACT_KIND, MISSION_KIND } from '../progress/constants/replacementKinds';
import { joinIdChanges } from '../storage/joins/joinIdChanges';
import { useStoredRecord, type RecordRules } from '../storage/useStoredRecord';
import type { KeyValueStorage } from '../storage/keyValueStorage';
import { readBookmarks, writeBookmarks } from './bookmarkStore';
import { NO_BOOKMARKS, type BookmarkKind, type Bookmarks } from './bookmarkTypes';
import { BookmarksContext, type BookmarksContextValue } from './BookmarksContext';
import { CLOUD_VALUE_LIMIT } from '../telegram/constants/cloudStorage';

const BOOKMARKS: RecordRules<Bookmarks> = {
  read: readBookmarks,
  write: writeBookmarks,
  join: (base, own, other) => ({
    facts: joinIdChanges(base.facts, own.facts, other.facts),
    missions: joinIdChanges(base.missions, own.missions, other.missions),
  }),
  empty: NO_BOOKMARKS,
};

export function BookmarksProvider({ storage, children }: { storage: KeyValueStorage; children: ReactNode }) {
  const record = useStoredRecord(storage, BOOKMARKS);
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
      const isRemoval = current[kind].includes(id);
      const ids = isRemoval ? current[kind].filter((other) => other !== id) : [...current[kind], id];
      const next = { ...current, [kind]: ids };
      // Bookmarks joined from two devices may be over the limit, and taking them off is the way back under it.
      return (isRemoval || JSON.stringify(next).length <= CLOUD_VALUE_LIMIT) && save(next);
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
      const facts = applyMarkReplacements(current.facts, FACT_KIND, replacements);
      const missions = applyMarkReplacements(current.missions, MISSION_KIND, replacements);
      if (facts !== current.facts || missions !== current.missions) {
        save({ facts, missions });
      }
    },
    [latest, save],
  );

  const contextValue = useMemo<BookmarksContextValue>(
    () => ({
      status,
      bookmarks: value,
      saveFailed: record.saveFailed,
      isBookmarked: (kind, id) => value[kind].includes(id),
      toggleBookmark,
      forgetBookmarks,
      moveBookmarks,
      retrySave: record.resave,
      retry: record.retry,
    }),
    [status, value, record.saveFailed, record.resave, record.retry, toggleBookmark, forgetBookmarks, moveBookmarks],
  );
  return <BookmarksContext value={contextValue}>{children}</BookmarksContext>;
}
