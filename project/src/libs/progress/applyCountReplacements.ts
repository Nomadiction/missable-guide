import type { IdReplacement } from '../bundle/bundleTypes';
import type { Counts } from './createCountStore';

// Moves the numbers of renamed records of one kind to their new ids. A number already under the new id is kept: the
// player marked it after the rename, so it is newer. Returns the same object when no replacement touches the numbers.
export function applyCountReplacements(counts: Counts, kind: string, replacements: IdReplacement[]): Counts {
  let next = counts;
  for (const replacement of replacements) {
    const moved = next[replacement.old];
    if (replacement.kind !== kind || moved === undefined) {
      continue;
    }
    const rest = Object.fromEntries(Object.entries(next).filter(([id]) => id !== replacement.old));
    next = replacement.new in rest ? rest : { ...rest, [replacement.new]: moved };
  }
  return next;
}
