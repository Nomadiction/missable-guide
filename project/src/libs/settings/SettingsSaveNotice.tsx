import { useStrings } from '../i18n/useStrings';
import { SaveFailure } from '../kit/SaveFailure';
import { useSettings } from './useSettings';

// One notice for the whole app, since the player may have left the settings before the save of a pick failed.
export function SettingsSaveNotice() {
  const strings = useStrings();
  const { saveFailed, retrySave } = useSettings();
  return (
    <SaveFailure
      isFailed={saveFailed}
      message={strings.saveFailed}
      retryLabel={strings.retry}
      savingLabel={strings.saving}
      savedLabel={strings.savedShort}
      onRetry={retrySave}
    />
  );
}
