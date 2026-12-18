import { useEffect } from 'react';

export interface TelegramButton {
  isMounted: () => boolean;
  show: () => void;
  hide: () => void;
  onClick: (listener: () => void) => () => void;
}

// Shows one of Telegram's own buttons while visible and lets go of its listener when hidden or left.
export function useTelegramButton(button: TelegramButton, visible: boolean, onPress: () => void): void {
  useEffect(() => {
    if (!button.isMounted()) {
      return undefined;
    }
    if (!visible) {
      button.hide();
      return undefined;
    }
    button.show();
    return button.onClick(onPress);
  }, [button, visible, onPress]);
}
