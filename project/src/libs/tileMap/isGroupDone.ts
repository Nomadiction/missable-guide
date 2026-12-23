import type { TileMapPoint } from './tileMapTypes';

// A numbered marker fades only with nothing left in it, so a faded one is safe to skip.
export function isGroupDone(points: Pick<TileMapPoint, 'isDone'>[]): boolean {
  return points.every(({ isDone }) => isDone);
}
