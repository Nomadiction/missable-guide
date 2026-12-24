import { useEffect, useMemo, useState } from 'react';

import { combineStatus } from '../../../libs/progress/combineStatus';
import { PROGRESS_RECORDS } from '../../../libs/progress/constants/progressRecords';
import { countMarks } from '../../../libs/progress/transfer/countMarks';
import { encodeMarks } from '../../../libs/progress/transfer/marksCode';
import type { SavedMarks } from '../../../libs/progress/transfer/savedMarks';
import { useProgress } from '../../../libs/progress/useProgress';

export interface MarksCode {
  code: string;
  count: number;
}

// The code of the marks as they are now, or null until every record is read. Made before the tap, since a browser lets
// a page copy only right after one and packing takes a moment.
export function useMarksCode(): MarksCode | null {
  const { statuses, counts, doneMissions, doneFacts, doneLocations, stepMasks } = useProgress();
  const isReady = combineStatus(statuses, PROGRESS_RECORDS) === 'ready';
  const marks = useMemo<SavedMarks>(
    () => ({
      counts,
      missions: [...doneMissions],
      facts: [...doneFacts],
      locations: [...doneLocations],
      steps: stepMasks,
    }),
    [counts, doneMissions, doneFacts, doneLocations, stepMasks],
  );
  const [marksCode, setMarksCode] = useState<MarksCode | null>(null);
  useEffect(() => {
    if (!isReady) {
      return undefined;
    }
    let isCurrent = true;
    void encodeMarks(marks).then((code) => {
      if (isCurrent) {
        setMarksCode({ code, count: countMarks(marks) });
      }
    });
    return () => {
      isCurrent = false;
    };
  }, [isReady, marks]);
  return marksCode;
}
