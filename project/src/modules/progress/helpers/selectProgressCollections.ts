import type { Collectible, Guide, MainFile } from '../../../libs/bundle/bundleTypes';
import { isPointOfCollection } from '../../../libs/bundle/isPointOfCollection';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';
import { keepShown } from '../../../libs/spoilers/keepShown';
import { selectDrawnLocations } from '../../../libs/spoilers/selectDrawnLocations';

export interface ProgressCategory {
  category: Collectible;
  // All sets, the closed ones too: marks in a closed set still count toward the category.
  sets: Collectible[];
  // The guides on how to collect it: those that cover a fact the category rests on.
  guides: Guide[];
  pointCount: number;
  // Whether the map draws enough of them to lead a route through.
  hasRoute: boolean;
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
  const guides = keepShown(data.guides, settings);
  const categories = allCategories.filter(isShown).map((category) => {
    const points = data.locations.filter((point) => isPointOfCollection(point, category.id, collectiblesById));
    return {
      category,
      sets: data.collectibles.filter((record) => record.parent === category.id),
      guides: guides.filter(({ covers }) => covers.facts.some((id) => category.facts.includes(id))),
      pointCount: points.length,
      hasRoute: selectDrawnLocations(points, settings).length > 1,
    };
  });
  return {
    categories,
    lockedCategories: allCategories.filter((record) => !isShown(record)),
    closedSetIds: new Set(closedSets.map((record) => record.id)),
  };
}
