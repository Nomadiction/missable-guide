import { useStrings } from '../../../libs/i18n/useStrings';
import { CheckboxField } from '../../../libs/kit/CheckboxField';
import { ErrorState } from '../../../libs/kit/ErrorState';
import { ProgressSaveNotice } from '../../../libs/progress/ProgressSaveNotice';
import { useProgress } from '../../../libs/progress/useProgress';
import { tapFeedback } from '../../../libs/telegram/tapFeedback';

export interface MissionDoneFieldProps {
  missionId: string;
}

// The done mark of one mission. It appears once the marks are read: a mark set before that would be lost.
export function MissionDoneField({ missionId }: MissionDoneFieldProps) {
  const strings = useStrings();
  const progress = useProgress();
  if (progress.status === 'loading') {
    return null;
  }
  if (progress.status === 'failed') {
    return <ErrorState message={strings.progressReadFailed} retryLabel={strings.retry} onRetry={progress.retry} />;
  }
  return (
    <>
      <CheckboxField
        label={strings.missionDoneLabel}
        checked={progress.doneMissions.has(missionId)}
        onChange={(done) => {
          tapFeedback();
          progress.markMission(missionId, done);
        }}
      />
      <ProgressSaveNotice />
    </>
  );
}
