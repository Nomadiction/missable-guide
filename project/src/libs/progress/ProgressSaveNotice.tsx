import { useEffect } from 'react';

import { useStrings } from '../i18n/useStrings';
import { Button } from '../kit/Button';
import { ErrorState } from '../kit/ErrorState';
import { Notice } from '../kit/Notice';
import { useUndo } from '../undo/useUndo';
import { useProgress } from './useProgress';

// One notice for the whole app, since done marks sit on many screens. An unsaved mark offers a retry, while a mark
// dropped for another device's marks has nothing to retry.
export function ProgressSaveNotice() {
  const strings = useStrings();
  const progress = useProgress();
  const { dismissUndo } = useUndo();
  const { changedElsewhere } = progress;
  // The change it offers to take back was dropped, so an undo would erase what the other device marked.
  useEffect(() => {
    if (changedElsewhere) {
      dismissUndo();
    }
  }, [changedElsewhere, dismissUndo]);
  if (progress.saveFailed) {
    return <ErrorState message={strings.progressSaveFailed} retryLabel={strings.retry} onRetry={progress.retrySave} />;
  }
  if (changedElsewhere) {
    return (
      <Notice tone="danger">
        <p>{strings.progressChangedElsewhere}</p>
        <Button variant="secondary" onClick={progress.dismissChangedElsewhere}>
          {strings.dismissNotice}
        </Button>
      </Notice>
    );
  }
  return null;
}
