import type { IdReplacement } from '../bundle/bundleTypes';
import type { Counts } from './createCountStore';

// Moves the numbers of renamed records of one kind to their new ids. A number already under the new id is joined with
// the moved one: a device with an older app may still count under the old id. Returns the same object when no
// replacement touches the numbers.
export function applyCountReplacements(
  counts: Counts,
  kind: string,
  replacements: IdReplacement[],
  join: (one: number, other: number) => number,
): Counts {
  let next = counts;
  for (const replacement of replacements) {
    const moved = next[replacement.old];
    if (replacement.kind !== kind || moved === undefined) {
      continue;
    }
    const rest = Object.fromEntries(Object.entries(next).filter(([id]) => id !== replacement.old));
    next = { ...rest, [replacement.new]: join(rest[replacement.new] ?? 0, moved) };
  }
  return next;
}
