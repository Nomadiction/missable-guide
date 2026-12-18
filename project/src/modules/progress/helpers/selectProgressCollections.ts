import type { Collectible, MainFile } from '../../../libs/bundle/bundleTypes';
import { isPointOfCollection } from '../../../libs/bundle/isPointOfCollection';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';

export interface ProgressCategory {
  category: Collectible;
  // All sets, the closed ones too: marks in a closed set still count toward the category.
  sets: Collectible[];
  pointCount: number;
}

export interface ProgressCollections {
  categories: ProgressCategory[];
  // Later categories, kept in place without their names.
  lockedCategories: Collectible[];
  closedSetIds: ReadonlySet<string>;
}

// What the progress screen lists for the player's chapter and spoiler mode.
export function selectProgressCollections(data: MainFile, settings: AppSettings): ProgressCollections {
  const isShown = (record: Collectible) => classifyFactVisibility(record, settings) === 'shown';
  const collectiblesById = new Map(data.collectibles.map((record) => [record.id, record]));
  const allCategories = data.collectibles.filter((record) => record.kind === 'category');
  const closedSets = data.collectibles.filter((record) => record.kind === 'set' && !isShown(record));
  const categories = allCategories.filter(isShown).map((category) => ({
    category,
    sets: data.collectibles.filter((record) => record.parent === category.id),
    pointCount: data.locations.filter((location) => isPointOfCollection(location, category.id, collectiblesById))
      .length,
  }));
  return {
    categories,
    lockedCategories: allCategories.filter((record) => !isShown(record)),
    closedSetIds: new Set(closedSets.map((record) => record.id)),
  };
}
