import type { IdReplacement } from '../bundle/bundleTypes';
import { COLLECTIBLE_KIND } from './constants/replacementKinds';
import type { CollectedCounts } from './progressTypes';

// Moves the count of a renamed collection to its new id. A count already under the new id is kept: the player marked
// it after the rename, so it is newer. Returns the same object when no replacement touches the counts.
export function applyCountReplacements(counts: CollectedCounts, replacements: IdReplacement[]): CollectedCounts {
  let next = counts;
  for (const replacement of replacements) {
    const moved = next[replacement.old];
    if (replacement.kind !== COLLECTIBLE_KIND || moved === undefined) {
      continue;
    }
    const rest = Object.fromEntries(Object.entries(next).filter(([collectionId]) => collectionId !== replacement.old));
    next = replacement.new in rest ? rest : { ...rest, [replacement.new]: moved };
  }
  return next;
}
