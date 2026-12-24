import { useState } from 'react';

// True once something the player saw unfinished is finished, and until it is not. What was finished before the screen
// opened, or is not read yet (null), is no reason to celebrate.
export function useJustDone(isDone: boolean | null): boolean {
  const [last, setLast] = useState(isDone);
  const [isJustDone, setIsJustDone] = useState(false);
  if (isDone !== last) {
    setLast(isDone);
    setIsJustDone(isDone === true && last === false);
  }
  return isJustDone;
}
