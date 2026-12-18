import {
  backButton,
  init,
  isTMA,
  miniApp,
  settingsButton,
  swipeBehavior,
  themeParams,
  viewport,
} from '@tma.js/sdk-react';

import { ROUTES } from '../routing/constants/routes';
import { resolveStartLink } from '../routing/resolveStartLink';
import { readStartParam } from './readStartParam';
import { tryTelegramCall } from './tryTelegramCall';

// Hash addresses of the app start with "#/". Telegram puts its launch parameters in the hash instead.
const ROUTE_HASH_PREFIX = '#/';

// Returns whether the app runs inside Telegram. Outside it, or when the client refuses the SDK, the app works as a
// plain web page instead of showing a blank screen. The launch hash goes either way: parameters the SDK does not
// accept would otherwise open the missing-page screen.
export function initTelegram(): boolean {
  try {
    return isTMA() && mountTelegram();
  } catch {
    return false;
  } finally {
    clearLaunchHash();
  }
}

// Once init() has worked the app is inside Telegram and keeps CloudStorage, whatever part fails after it: falling
// back to localStorage there would hide the player's stored answers and split the marks between two stores.
// A part that fails leaves browser defaults for that part only: design tokens cover a missing theme, in-app links a
// missing back button, and the page shows without ready().
function mountTelegram(): boolean {
  init();
  tryTelegramCall(() => backButton.mount());
  tryTelegramCall(() => {
    themeParams.mount();
    // Theme colours become --tg-theme-* variables, which the design tokens read with browser fallbacks.
    themeParams.bindCssVars();
  });
  tryTelegramCall(() => settingsButton.mount());
  tryTelegramCall(() => swipeBehavior.mount());
  tryTelegramCall(() => {
    miniApp.mount();
    // Telegram's header and the page behind it take the page colour, so the client's bar and the app read as one.
    miniApp.setHeaderColor.ifAvailable('secondary_bg_color');
    miniApp.setBgColor.ifAvailable('secondary_bg_color');
    miniApp.setBottomBarColor.ifAvailable('bottom_bar_bg_color');
  });
  tryTelegramCall(
    () =>
      void viewport
        .mount()
        .then(() => viewport.bindCssVars())
        .catch(() => undefined),
  );
  tryTelegramCall(() => miniApp.ready());
  return true;
}

// The hash router would read "#tgWebAppData=..." as an unknown path. The SDK has read the parameters by now and
// reads them again from the navigation entry, so the hash can become the screen the link asked for, or the start.
// An app address already in the hash is a reload, which keeps its screen instead of jumping back to the link's.
function clearLaunchHash(): void {
  if (!window.location.hash.startsWith(ROUTE_HASH_PREFIX)) {
    const startParam = readStartParam();
    const path = (startParam ? resolveStartLink(startParam) : null) ?? ROUTES.home;
    window.history.replaceState(window.history.state, '', `#${path}`);
  }
}
