import type { Collectible } from '../../../libs/bundle/bundleTypes';
import type { CollectedCounts } from '../../../libs/progress/progressTypes';
import { countFullSets } from './countFullSets';
import type { ProgressCategory } from './selectProgressCollections';
import { sumCollected } from './sumCollected';

export interface HundredRow {
  category: Collectible;
  // What the game counts in this row of its 100% checklist: single items or full sets.
  unit: 'items' | 'sets';
  // Never above the target: 120 of 100 would read as a mistake.
  have: number;
  target: number;
}

// The collections the game's 100% checklist asks for, each with how far the player's marks reach.
export function selectHundredRows(
  categories: Pick<ProgressCategory, 'category' | 'sets'>[],
  counts: CollectedCounts,
): HundredRow[] {
  return categories.flatMap(({ category, sets }): HundredRow[] => {
    if (category.required_sets !== undefined) {
      const target = category.required_sets;
      return [{ category, unit: 'sets', have: Math.min(countFullSets(sets, counts), target), target }];
    }
    if (category.required_for_100 !== undefined) {
      const target = category.required_for_100;
      return [{ category, unit: 'items', have: Math.min(sumCollected(category, sets, counts), target), target }];
    }
    return [];
  });
}
