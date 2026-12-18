import { useState } from 'react';

import { useStrings } from '../i18n/useStrings';
import { Button } from '../kit/Button';
import { LiveRegion } from '../kit/LiveRegion';
import type { BookmarkKind } from './bookmarkTypes';
import { useBookmarks } from './useBookmarks';

export interface BookmarkToggleProps {
  kind: BookmarkKind;
  id: string;
  // The text the button marks, so each of the same-named buttons on a screen is told apart.
  describedBy?: string;
}

// Waits for the bookmarks to be read, since a tap before that would overwrite them.
export function BookmarkToggle({ kind, id, describedBy }: BookmarkToggleProps) {
  const strings = useStrings();
  const bookmarks = useBookmarks();
  const [isFull, setIsFull] = useState(false);
  if (bookmarks.status !== 'ready') {
    return null;
  }
  return (
    <>
      <Button
        variant="secondary"
        pressed={bookmarks.isBookmarked(kind, id)}
        {...(describedBy ? { describedBy } : {})}
        onClick={() => setIsFull(!bookmarks.toggleBookmark(kind, id))}
      >
        {/* A mission screen also carries the cards of its facts, so its own button needs a name of its own. */}
        {kind === 'missions' ? strings.bookmarkMissionToggle : strings.bookmarkToggle}
      </Button>
      <LiveRegion>{isFull ? strings.bookmarksFull : ''}</LiveRegion>
    </>
  );
}
