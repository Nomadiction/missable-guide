import { tapFeedback } from '../telegram/tapFeedback';
import type { ProgressContextValue } from './ProgressContext';
import type { ProgressRecord } from './progressTypes';
import { useProgress } from './useProgress';

export type DoneMarkKind = Exclude<ProgressRecord, 'counts'>;

export interface DoneMark {
  done: boolean;
  change: (done: boolean) => void;
}

// Null until the marks are read, since a tap before that would overwrite them.
export function useDoneMark(kind: DoneMarkKind, id: string): DoneMark | null {
  const progress = useProgress();
  if (progress.statuses[kind] !== 'ready') {
    return null;
  }
  const { ids, mark } = selectMarks(progress, kind);
  return {
    done: ids.has(id),
    change: (done) => {
      tapFeedback();
      mark(id, done);
    },
  };
}

function selectMarks(progress: ProgressContextValue, kind: DoneMarkKind) {
  switch (kind) {
    case 'missions':
      return { ids: progress.doneMissions, mark: progress.markMission };
    case 'facts':
      return { ids: progress.doneFacts, mark: progress.markFact };
    case 'locations':
      return { ids: progress.doneLocations, mark: progress.markLocation };
  }
}
