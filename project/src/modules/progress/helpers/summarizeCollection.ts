import type { CollectedCounts } from '../../../libs/progress/progressTypes';
import { selectHundredRows } from './selectHundredRows';
import type { ProgressCategory } from './selectProgressCollections';
import { sumCollected } from './sumCollected';

export interface CollectionSummary {
  unit: 'items' | 'sets';
  have: number;
  target: number;
}

// How far a collection has got in one number: against what 100% asks for, or against its whole size when 100% does
// not ask for it.
export function summarizeCollection(
  { category, sets }: Pick<ProgressCategory, 'category' | 'sets'>,
  counts: CollectedCounts,
): CollectionSummary {
  const [row] = selectHundredRows([{ category, sets }], counts);
  return row ?? { unit: 'items', have: sumCollected(category, sets, counts), target: category.total ?? 0 };
}
