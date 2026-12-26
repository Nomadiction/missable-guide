import { useState } from 'react';

import { Button } from './Button';
import { LiveRegion } from './LiveRegion';
import { Notice } from './Notice';

export interface SaveFailureProps {
  isFailed: boolean;
  message: string;
  retryLabel: string;
  // On the button while the retry is on its way.
  savingLabel: string;
  // Heard once a retry worked, since the notice then leaves without a word.
  savedLabel: string;
  // Settles once the storage has answered, whatever the answer.
  onRetry: () => Promise<void>;
}

// A save that failed and a retry that shows it is working. Stays mounted without a failure, to tell of the save.
export function SaveFailure({ isFailed, message, retryLabel, savingLabel, savedLabel, onRetry }: SaveFailureProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [retries, setRetries] = useState(0);
  const retry = async () => {
    setIsSaving(true);
    await onRetry();
    setIsSaving(false);
    setRetries((count) => count + 1);
  };
  return (
    <>
      <LiveRegion isOnlyHeard>{!isFailed && retries > 0 ? savedLabel : ''}</LiveRegion>
      {isFailed && (
        <Notice tone="danger">
          {/* A new element for every failed retry, since the same words left in place are not read out again. */}
          <p key={retries}>{message}</p>
          <Button variant="secondary" waiting={isSaving} onClick={() => void retry()}>
            {isSaving ? savingLabel : retryLabel}
          </Button>
        </Notice>
      )}
    </>
  );
}
