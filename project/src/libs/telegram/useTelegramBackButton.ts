import { backButton } from '@tma.js/sdk-react';
import { useEffect } from 'react';

// Telegram's own back button replaces a drawn one. It is shown on every screen but home and the first launch.
export function useTelegramBackButton(visible: boolean, onBack: () => void): void {
  useEffect(() => {
    if (!backButton.isMounted()) {
      return undefined;
    }
    if (!visible) {
      backButton.hide();
      return undefined;
    }
    backButton.show();
    return backButton.onClick(onBack);
  }, [visible, onBack]);
}
