import type { Collectible, Location } from './bundleTypes';

// A point belongs to a collection when it carries the collection itself or one of its sets.
export function isPointOfCollection(
  location: Location,
  collectionId: string,
  collectiblesById: Map<string, Collectible>,
): boolean {
  if (location.collectible === undefined) {
    return false;
  }
  return location.collectible === collectionId || collectiblesById.get(location.collectible)?.parent === collectionId;
}
