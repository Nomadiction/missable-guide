import { settingsButton } from '@tma.js/sdk-react';

import { useTelegramButton } from './useTelegramButton';

// Telegram's ⋯ menu item for settings, kept beside the header icon since many players never open that menu.
export function useTelegramSettingsButton(visible: boolean, onOpen: () => void): void {
  useTelegramButton(settingsButton, visible, onOpen);
}
