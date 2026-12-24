import type { TileMapSpot } from '../../../libs/tileMap/tileMapTypes';
import { measureRoute } from './measureRoute';

// The order to visit the points in, by straight lines: the given order, with every stretch turned around that makes the
// whole shorter (the 2-opt move). The shortest way of all would take far longer to find and save the player seconds.
export function planRoute<T extends TileMapSpot>(points: readonly T[]): T[] {
  let current = [...points];
  let currentLength = measureRoute(current);
  let isShorter = true;
  while (isShorter) {
    isShorter = false;
    for (let from = 0; from < current.length - 1; from += 1) {
      for (let to = from + 1; to < current.length; to += 1) {
        const turned = [...current.slice(0, from), ...current.slice(from, to + 1).reverse(), ...current.slice(to + 1)];
        const length = measureRoute(turned);
        // A hair of a difference may be rounding, which would turn the same stretch back and forth for ever.
        if (length < currentLength - 0.001) {
          current = turned;
          currentLength = length;
          isShorter = true;
        }
      }
    }
  }
  return current;
}
