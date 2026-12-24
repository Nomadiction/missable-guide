import type { Guide } from '../../bundle/bundleTypes';
import { buildFullMask } from '../stepMask';
import type { SavedMarks } from './savedMarks';

// Two halves of a guide done on two accounts make it whole, and the mark of its fact or mission tells that it is.
export function finishFullGuides(marks: SavedMarks, guides: readonly Guide[]): SavedMarks {
  const finished = guides.filter(({ id, steps }) => marks.steps[id] === buildFullMask(steps));
  const finishedIds = new Set(finished.map(({ id }) => id));
  const collectIds = (kind: Guide['mark']['kind']) =>
    finished.filter(({ mark }) => mark.kind === kind).map(({ mark }) => mark.id);
  return {
    ...marks,
    missions: [...new Set([...marks.missions, ...collectIds('mission')])],
    facts: [...new Set([...marks.facts, ...collectIds('fact')])],
    steps: Object.fromEntries(Object.entries(marks.steps).filter(([id]) => !finishedIds.has(id))),
  };
}
