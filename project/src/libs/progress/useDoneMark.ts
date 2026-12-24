import { useStrings } from '../i18n/useStrings';
import { tapFeedback } from '../telegram/tapFeedback';
import { useUndo } from '../undo/useUndo';
import { type DoneMarkKind, selectMarks } from './selectMarks';
import { useProgress } from './useProgress';

export interface DoneMark {
  done: boolean;
  change: (done: boolean) => void;
}

// Null until the marks are read, since a tap before that would overwrite them.
export function useDoneMark(kind: DoneMarkKind, id: string): DoneMark | null {
  const strings = useStrings();
  const progress = useProgress();
  const { offerUndo, dismissUndo } = useUndo();
  if (progress.statuses[kind] !== 'ready') {
    return null;
  }
  const { ids, mark } = selectMarks(progress, kind);
  return {
    done: ids.has(id),
    change: (done) => {
      tapFeedback();
      mark(id, done);
      // A mark taken back is an undo already, and it leaves nothing for the last one to undo.
      if (done) {
        offerUndo({ text: strings.markedDone, undo: () => mark(id, false) });
      } else {
        dismissUndo();
      }
    },
  };
}
