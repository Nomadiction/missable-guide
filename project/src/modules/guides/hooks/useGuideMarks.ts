import type { Guide } from '../../../libs/bundle/bundleTypes';
import { GUIDE_MARK_RECORDS } from '../../../libs/progress/constants/guideMarkRecords';
import { selectMarks } from '../../../libs/progress/selectMarks';
import { useProgress } from '../../../libs/progress/useProgress';
import { successFeedback } from '../../../libs/telegram/successFeedback';
import { tapFeedback } from '../../../libs/telegram/tapFeedback';
import { useUndo } from '../../../libs/undo/useUndo';
import { useStrings } from '../../../libs/i18n/useStrings';
import { buildFullMask, changeStep, hasStep } from '../../../libs/progress/stepMask';

export interface GuideMarks {
  done: boolean;
  doneSteps: ReadonlySet<number>;
  // The last step done finishes the guide, and a step taken back opens a finished one again.
  markStep: (stepNumber: number, done: boolean) => void;
  // The guide as a whole. Taking the mark back returns the steps ticked before it, so a stray tap loses nothing.
  markGuide: (done: boolean) => void;
}

// The ticks of one guide. The guide itself is done by the mark of its fact or mission, and the stored steps are those
// ticked before it. Null until both are read, since a tap before that would overwrite them.
export function useGuideMarks(guide: Guide): GuideMarks | null {
  const strings = useStrings();
  const progress = useProgress();
  const { offerUndo, dismissUndo } = useUndo();
  const record = GUIDE_MARK_RECORDS[guide.mark.kind];
  if (progress.statuses.steps !== 'ready' || progress.statuses[record] !== 'ready') {
    return null;
  }
  const { ids, mark } = selectMarks(progress, record);
  const done = ids.has(guide.mark.id);
  const full = buildFullMask(guide.steps);
  const mask = done ? full : (progress.stepMasks[guide.id] ?? 0) & full;
  return {
    done,
    doneSteps: new Set(guide.steps.map((step) => step.n).filter((number) => hasStep(mask, number))),
    markStep: (stepNumber, isStepDone) => {
      const nextMask = changeStep(mask, stepNumber, isStepDone);
      const isFinished = nextMask === full;
      if (isFinished) {
        successFeedback();
      } else {
        tapFeedback();
      }
      if (isFinished !== done) {
        mark(guide.mark.id, isFinished);
      }
      // The last tick is told by the mark alone, so the mark taken back opens the guide on its last step.
      progress.saveSteps(guide.id, isFinished ? mask : nextMask);
      // An undo offered before would take back more than this tap.
      dismissUndo();
    },
    markGuide: (isDone) => {
      mark(guide.mark.id, isDone);
      if (isDone) {
        successFeedback();
        offerUndo({ text: strings.markedDone, undo: () => mark(guide.mark.id, false) });
      } else {
        tapFeedback();
        dismissUndo();
      }
    },
  };
}
