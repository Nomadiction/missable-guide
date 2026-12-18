import { useStrings } from '../i18n/useStrings';
import { Button } from '../kit/Button';
import { ErrorState } from '../kit/ErrorState';
import { Notice } from '../kit/Notice';
import { useBookmarks } from './useBookmarks';

// One notice for the whole app, since a bookmark button sits on many screens and on every fact card: a failed save
// says so wherever the player is, and a failed read explains why the buttons are gone.
export function BookmarksNotice() {
  const strings = useStrings();
  const bookmarks = useBookmarks();
  if (bookmarks.status === 'failed') {
    return <ErrorState message={strings.bookmarksReadFailed} retryLabel={strings.retry} onRetry={bookmarks.retry} />;
  }
  if (bookmarks.saveFailed) {
    return (
      <ErrorState message={strings.bookmarksSaveFailed} retryLabel={strings.retry} onRetry={bookmarks.retrySave} />
    );
  }
  if (bookmarks.changedElsewhere) {
    return (
      <Notice tone="danger">
        <p>{strings.bookmarksChangedElsewhere}</p>
        <Button variant="secondary" onClick={bookmarks.dismissChangedElsewhere}>
          {strings.dismissNotice}
        </Button>
      </Notice>
    );
  }
  return null;
}
