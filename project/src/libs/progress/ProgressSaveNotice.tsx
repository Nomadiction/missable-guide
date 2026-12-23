import { useStrings } from '../i18n/useStrings';
import { Button } from '../kit/Button';
import { ErrorState } from '../kit/ErrorState';
import { Notice } from '../kit/Notice';
import { useProgress } from './useProgress';

// One notice for the whole app, since done marks sit on many screens. An unsaved mark offers a retry, while a mark
// dropped for another device's marks has nothing to retry.
export function ProgressSaveNotice() {
  const strings = useStrings();
  const progress = useProgress();
  if (progress.saveFailed) {
    return <ErrorState message={strings.progressSaveFailed} retryLabel={strings.retry} onRetry={progress.retrySave} />;
  }
  if (progress.changedElsewhere) {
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
