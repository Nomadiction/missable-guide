import { useStrings } from '../i18n/useStrings';
import { SaveFailure } from '../kit/SaveFailure';
import { useProgress } from './useProgress';

// One notice for the whole app, since done marks sit on many screens.
export function ProgressSaveNotice() {
  const strings = useStrings();
  const progress = useProgress();
  return (
    <SaveFailure
      isFailed={progress.saveFailed}
      message={strings.progressSaveFailed}
      retryLabel={strings.retry}
      savingLabel={strings.saving}
      savedLabel={strings.savedShort}
      onRetry={progress.retrySave}
    />
  );
}
