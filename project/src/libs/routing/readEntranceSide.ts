import type { ScreenSide } from '../kit/enterScreen';

const SIDES: readonly unknown[] = ['left', 'right'] satisfies ScreenSide[];

// The side a link says its screen lies on, kept in the state of the address: chapter 1 lies to the left of chapter 2.
export function readEntranceSide(state: unknown): ScreenSide | undefined {
  const side = typeof state === 'object' && state !== null && 'side' in state ? state.side : undefined;
  return SIDES.includes(side) ? (side as ScreenSide) : undefined;
}
