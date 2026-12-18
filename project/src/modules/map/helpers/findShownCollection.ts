import type { Collectible } from '../../../libs/bundle/bundleTypes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';

// The collection the address narrows the points to. A later chapter's collection is left out, as if it were not
// asked for, since the filter notice would say its name.
export function findShownCollection(
  collectibles: Collectible[],
  collectionId: string | null,
  settings: AppSettings,
): Collectible | undefined {
  const collection = collectibles.find((record) => record.id === collectionId);
  return collection && classifyFactVisibility(collection, settings) === 'shown' ? collection : undefined;
}
