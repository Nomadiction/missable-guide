import { useStrings } from '../../../libs/i18n/useStrings';
import { LiveRegion } from '../../../libs/kit/LiveRegion';
import { Notice } from '../../../libs/kit/Notice';
import type { AnswersSaveState } from '../hooks/useSettingsAnswers';

// Stands right over the save button, so a failed save is read where it was asked for.
export function SaveAnswersStatus({ saveState }: { saveState: AnswersSaveState }) {
  const strings = useStrings();
  return (
    <>
      {saveState === 'failed' && (
        <Notice tone="danger">
          <p>{strings.saveFailed}</p>
        </Notice>
      )}
      <LiveRegion>{saveState === 'saved' ? strings.saved : ''}</LiveRegion>
    </>
  );
}
