import { useStrings } from '../i18n/useStrings';
import { ErrorState } from '../kit/ErrorState';
import { combineStatus } from './combineStatus';
import type { ProgressRecord } from './progressTypes';
import { useProgress } from './useProgress';

export interface ProgressReadNoticeProps {
  // The records the screen shows.
  records: readonly ProgressRecord[];
}

// Says why a screen with done marks has none to press, and offers to read them again.
export function ProgressReadNotice({ records }: ProgressReadNoticeProps) {
  const strings = useStrings();
  const progress = useProgress();
  return combineStatus(progress.statuses, records) === 'failed' ? (
    <ErrorState message={strings.progressReadFailed} retryLabel={strings.retry} onRetry={progress.retry} />
  ) : null;
}
