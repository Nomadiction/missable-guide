import { buildPath } from './buildPath';
import { NEXT_PATH_STATE } from './constants/nextPath';

// The address the first questions were asked on the way to, or home for a player who opened them directly.
export function readNextPath(state: unknown): string {
  const path = typeof state === 'object' && state !== null ? (state as Record<string, unknown>)[NEXT_PATH_STATE] : null;
  return typeof path === 'string' ? path : buildPath('home');
}
