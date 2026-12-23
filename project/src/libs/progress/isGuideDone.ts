import type { Guide } from '../bundle/bundleTypes';
import type { ProgressContextValue } from './ProgressContext';

// A guide is done by the tick its fact or mission has anywhere in the app.
export function isGuideDone(
  { mark }: Pick<Guide, 'mark'>,
  { doneFacts, doneMissions }: Pick<ProgressContextValue, 'doneFacts' | 'doneMissions'>,
): boolean {
  return (mark.kind === 'fact' ? doneFacts : doneMissions).has(mark.id);
}
