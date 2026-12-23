import { tapFeedback } from '../telegram/tapFeedback';
import { type DoneMarkKind, selectMarks } from './selectMarks';
import { useProgress } from './useProgress';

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
