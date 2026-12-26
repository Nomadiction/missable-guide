import { createContext } from 'react';

import type { IdReplacement } from '../bundle/bundleTypes';
import type { RecordStatus } from '../storage/recordStatus';
import type { BookmarkKind, Bookmarks } from './bookmarkTypes';

export interface BookmarksContextValue {
  status: RecordStatus;
  bookmarks: Bookmarks;
  // True while the bookmarks on screen are newer than the last write that reached the storage.
  saveFailed: boolean;
  isBookmarked: (kind: BookmarkKind, id: string) => boolean;
  // False, with nothing changed, before the read or when the record would outgrow one CloudStorage value.
  toggleBookmark: (kind: BookmarkKind, id: string) => boolean;
  forgetBookmarks: (gone: Bookmarks) => void;
  moveBookmarks: (replacements: IdReplacement[]) => void;
  retrySave: () => Promise<void>;
  retry: () => void;
}

export const BookmarksContext = createContext<BookmarksContextValue | null>(null);
