import type { Collectible, Location } from './bundleTypes';

// What a map point is found by: its name, the words that lead to it on the spot, its set and the collection over it.
export function readPointTexts(
  location: Location,
  collectiblesById: ReadonlyMap<string, Collectible>,
): (string | undefined)[] {
  const set = collectiblesById.get(location.collectible ?? '');
  const category = collectiblesById.get(set?.parent ?? '');
  return [location.title, location.landmark_hint, set?.title, category?.title];
}
