import { MIN_FIT_ROOM_PX } from './constants/markers';

// The paddings before and after the points along one side of the map, shrunk alike where they would leave no room for
// the points themselves: on a phone turned on its side the controls cover nearly all of the map.
export function limitFitPadding(size: number, before: number, after: number): [number, number] {
  const share = Math.min(1, Math.max(0, size - MIN_FIT_ROOM_PX) / (before + after));
  return [before * share, after * share];
}
