import { useRef } from 'react';

import { BookmarksNotice } from '../libs/bookmarks/BookmarksNotice';
import { useBookmarks } from '../libs/bookmarks/useBookmarks';
import { useFocusOnRemoval } from '../libs/kit/useFocusOnRemoval';
import { ProgressSaveNotice } from '../libs/progress/ProgressSaveNotice';
import { useProgress } from '../libs/progress/useProgress';
import { SettingsSaveNotice } from '../libs/settings/SettingsSaveNotice';
import { useSettings } from '../libs/settings/useSettings';

// What failed to be stored or read, over every screen. Stays in sight, since the button that failed may be far down a
// long list.
export function AppNotices() {
  const noticesRef = useRef<HTMLDivElement>(null);
  const bookmarks = useBookmarks();
  const progress = useProgress();
  const settings = useSettings();
  const failures = [bookmarks.status === 'failed', bookmarks.saveFailed, progress.saveFailed, settings.saveFailed];
  // A retry that worked takes its button away, and the keyboard would start from the top of the page.
  useFocusOnRemoval(failures.filter(Boolean).length, noticesRef, { preventScroll: true });
  return (
    <div className="app-layout-notices" ref={noticesRef} tabIndex={-1}>
      <BookmarksNotice />
      <ProgressSaveNotice />
      <SettingsSaveNotice />
    </div>
  );
}
