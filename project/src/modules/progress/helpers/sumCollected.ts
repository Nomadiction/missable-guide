import type { Collectible } from '../../../libs/bundle/bundleTypes';
import type { CollectedCounts } from '../../../libs/progress/progressTypes';

// A category with sets is the sum of its sets, a category without sets is counted on its own.
export function sumCollected(category: Collectible, sets: Collectible[], counts: CollectedCounts): number {
  if (sets.length === 0) {
    return counts[category.id] ?? 0;
  }
  return sets.reduce((sum, set) => sum + (counts[set.id] ?? 0), 0);
}
