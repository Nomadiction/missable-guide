import type { ProgressContextValue } from './ProgressContext';
import type { ProgressRecord } from './progressTypes';

export type DoneMarkKind = Exclude<ProgressRecord, 'counts' | 'steps'>;

// The done ids of one kind and the way to change them.
export function selectMarks(progress: ProgressContextValue, kind: DoneMarkKind) {
  switch (kind) {
    case 'missions':
      return { ids: progress.doneMissions, mark: progress.markMission };
    case 'facts':
      return { ids: progress.doneFacts, mark: progress.markFact };
    case 'locations':
      return { ids: progress.doneLocations, mark: progress.markLocation };
  }
}
