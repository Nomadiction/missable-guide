import { swipeBehavior } from '@tma.js/sdk-react';
import { useEffect } from 'react';

import { tryTelegramCall } from './tryTelegramCall';

// While a map is on screen, a downward drag pans it instead of folding the Mini App away. Outside Telegram, or in a
// client without the setting, the map still pans and the client may fold the app on a fast downward swipe.
export function useHoldTelegramVerticalSwipes(): void {
  useEffect(() => {
    tryTelegramCall(() => swipeBehavior.disableVertical.ifAvailable());
    return () => tryTelegramCall(() => swipeBehavior.enableVertical.ifAvailable());
  }, []);
}
