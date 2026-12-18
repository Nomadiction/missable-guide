import { useStrings } from '../i18n/useStrings';
import { ErrorState } from '../kit/ErrorState';
import { ScreenSkeleton } from '../kit/ScreenSkeleton';
import type { RecordStatus } from '../storage/recordStatus';

export interface SettingsLoadStateProps {
  status: Exclude<RecordStatus, 'ready'>;
  onRetry: () => void;
}

// What stands in place of a screen until the stored answers are read: a failed read offers a retry, never the
// first-launch questions, where a save would overwrite the record that could not be read.
export function SettingsLoadState({ status, onRetry }: SettingsLoadStateProps) {
  const strings = useStrings();
  if (status === 'loading') {
    return <ScreenSkeleton label={strings.loadingGuide} />;
  }
  return <ErrorState message={strings.settingsReadFailed} retryLabel={strings.retry} onRetry={onRetry} />;
}
