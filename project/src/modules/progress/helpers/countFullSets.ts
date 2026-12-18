import type { Collectible } from '../../../libs/bundle/bundleTypes';
import type { CollectedCounts } from '../../../libs/progress/progressTypes';

// A set is full when every item of it is marked.
export function countFullSets(sets: Collectible[], counts: CollectedCounts): number {
  return sets.filter((set) => set.total !== undefined && (counts[set.id] ?? 0) >= set.total).length;
}
