import type { Location } from '../../../libs/bundle/bundleTypes';

// How many of the points each layer holds. A layer without one is left out.
export function countLayers(points: Location[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const { layer } of points) {
    counts.set(layer, (counts.get(layer) ?? 0) + 1);
  }
  return counts;
}
