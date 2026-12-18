import type { Collectible } from '../../../libs/bundle/bundleTypes';
import type { CollectedCounts } from '../../../libs/progress/progressTypes';
import { sumCollected } from './sumCollected';

// The count for the 100% row stops at the target: 120 of 100 would read as a mistake.
export function countTowardHundred(category: Collectible, sets: Collectible[], counts: CollectedCounts): number {
  return Math.min(sumCollected(category, sets, counts), category.required_for_100 ?? 0);
}
