import { useStrings } from '../i18n/useStrings';
import { ErrorState } from '../kit/ErrorState';
import { SaveFailure } from '../kit/SaveFailure';
import { useBookmarks } from './useBookmarks';

// One notice for the whole app, since a bookmark button sits on many screens and on every fact card: a failed save
// says so wherever the player is, and a failed read explains why the buttons are gone.
export function BookmarksNotice() {
  const strings = useStrings();
  const bookmarks = useBookmarks();
  if (bookmarks.status === 'failed') {
    return <ErrorState message={strings.bookmarksReadFailed} retryLabel={strings.retry} onRetry={bookmarks.retry} />;
  }
  return (
    <SaveFailure
      isFailed={bookmarks.saveFailed}
      message={strings.bookmarksSaveFailed}
      retryLabel={strings.retry}
      savingLabel={strings.saving}
      savedLabel={strings.savedShort}
      onRetry={bookmarks.retrySave}
    />
  );
}
