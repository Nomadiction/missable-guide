import { hapticFeedback } from '@tma.js/sdk-react';

// A light tick when a mark or a bookmark changes, as native apps give, and nothing where the client has no haptics.
export function tapFeedback(): void {
  if (hapticFeedback.selectionChanged.isAvailable()) {
    hapticFeedback.selectionChanged();
  }
}
