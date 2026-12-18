import { backButton } from '@tma.js/sdk-react';

import { useTelegramButton } from './useTelegramButton';

// Telegram's own back button replaces a drawn one. It is shown on every screen but home and the first launch.
export function useTelegramBackButton(visible: boolean, onBack: () => void): void {
  useTelegramButton(backButton, visible, onBack);
}
