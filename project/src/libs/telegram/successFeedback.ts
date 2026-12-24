import { hapticFeedback } from '@tma.js/sdk-react';

// The stronger double tap native apps give for something finished, over the light tick of one mark.
export function successFeedback(): void {
  if (hapticFeedback.notificationOccurred.isAvailable()) {
    hapticFeedback.notificationOccurred('success');
  }
}
