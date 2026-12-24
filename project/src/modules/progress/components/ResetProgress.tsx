import { useEffect, useId, useRef, useState } from 'react';

import { useStrings } from '../../../libs/i18n/useStrings';
import { Button } from '../../../libs/kit/Button';
import { LiveRegion } from '../../../libs/kit/LiveRegion';
import { Notice } from '../../../libs/kit/Notice';
import { combineStatus } from '../../../libs/progress/combineStatus';
import { PROGRESS_RECORDS } from '../../../libs/progress/constants/progressRecords';
import { useProgress } from '../../../libs/progress/useProgress';
import { useSettings } from '../../../libs/settings/useSettings';
import { useUndo } from '../../../libs/undo/useUndo';

type ResetStep = 'idle' | 'confirm' | 'running' | 'failed';

// Deletes the marks and then the answers, as the privacy policy promises, after which the app asks the first
// questions again. Bookmarks stay: they are removed one by one. Nothing can be brought back, so it asks once more.
export function ResetProgress() {
  const strings = useStrings();
  const progress = useProgress();
  const { clear } = useSettings();
  const { dismissUndo } = useUndo();
  const [step, setStep] = useState<ResetStep>('idle');
  const resetButton = useRef<HTMLButtonElement>(null);
  const yesButton = useRef<HTMLButtonElement>(null);
  const asked = useRef(false);
  // Focus lands on the yes button, so the warning is read out as its description.
  const warningId = useId();
  // The button the player pressed disappears, so focus goes to the one that took its place.
  useEffect(() => {
    if (step === 'confirm') {
      asked.current = true;
      yesButton.current?.focus();
    } else if ((step === 'idle' || step === 'failed') && asked.current) {
      resetButton.current?.focus();
    }
  }, [step]);
  const deleteEverything = () => {
    setStep('running');
    // An undo offered a moment ago would write a deleted count again.
    dismissUndo();
    progress
      .reset()
      .then(clear)
      .catch(() => setStep('failed'));
  };
  const isAsking = step === 'confirm' || step === 'running';
  return (
    <>
      {isAsking ? (
        <Notice tone="warning">
          <p id={warningId}>{strings.resetProgressConfirm}</p>
          <Button ref={yesButton} describedBy={warningId} disabled={step === 'running'} onClick={deleteEverything}>
            {strings.resetProgressYes}
          </Button>
          <Button variant="secondary" disabled={step === 'running'} onClick={() => setStep('idle')}>
            {strings.cancel}
          </Button>
        </Notice>
      ) : (
        <Button
          ref={resetButton}
          variant="secondary"
          disabled={combineStatus(progress.statuses, PROGRESS_RECORDS) !== 'ready'}
          onClick={() => setStep('confirm')}
        >
          {strings.resetProgress}
        </Button>
      )}
      <LiveRegion>{step === 'failed' ? strings.resetProgressFailed : ''}</LiveRegion>
    </>
  );
}
