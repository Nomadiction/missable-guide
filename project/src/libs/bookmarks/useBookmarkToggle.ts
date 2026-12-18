import { useState } from 'react';

import { tapFeedback } from '../telegram/tapFeedback';
import type { BookmarkKind } from './bookmarkTypes';
import { useBookmarks } from './useBookmarks';

export interface BookmarkToggleState {
  pressed: boolean;
  // True after a tap that Telegram's storage had no room for.
  isFull: boolean;
  toggle: () => void;
}

// Null until the bookmarks are read, since a tap before that would overwrite them.
export function useBookmarkToggle(kind: BookmarkKind, id: string): BookmarkToggleState | null {
  const bookmarks = useBookmarks();
  const [isFull, setIsFull] = useState(false);
  if (bookmarks.status !== 'ready') {
    return null;
  }
  return {
    pressed: bookmarks.isBookmarked(kind, id),
    isFull,
    toggle: () => {
      const saved = bookmarks.toggleBookmark(kind, id);
      // A bookmark refused for lack of room gets its notice instead of the tick of a done tap.
      if (saved) {
        tapFeedback();
      }
      setIsFull(!saved);
    },
  };
}
