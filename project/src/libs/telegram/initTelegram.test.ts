import {
  backButton,
  init,
  isTMA,
  miniApp,
  retrieveLaunchParams,
  settingsButton,
  swipeBehavior,
} from '@tma.js/sdk-react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { initTelegram } from './initTelegram';

vi.mock('@tma.js/sdk-react', () => ({
  init: vi.fn(),
  isTMA: vi.fn(),
  retrieveLaunchParams: vi.fn(() => ({})),
  backButton: { mount: vi.fn() },
  settingsButton: { mount: vi.fn() },
  swipeBehavior: { mount: vi.fn() },
  themeParams: { mount: vi.fn(), bindCssVars: vi.fn() },
  miniApp: {
    mount: vi.fn(),
    ready: vi.fn(),
    setHeaderColor: { ifAvailable: vi.fn() },
    setBgColor: { ifAvailable: vi.fn() },
    setBottomBarColor: { ifAvailable: vi.fn() },
  },
  viewport: { mount: vi.fn(() => Promise.resolve()), bindCssVars: vi.fn() },
}));

// isTMA has a promise overload too. The app calls the synchronous one.
const isTelegram = vi.mocked(isTMA as () => boolean);
const LAUNCH_HASH = '#tgWebAppData=user%3Dx&tgWebAppVersion=8.0';

describe('initTelegram', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', `/${LAUNCH_HASH}`);
    vi.mocked(init).mockReset();
  });

  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('opens on the guide start instead of reading the launch parameters as a path', () => {
    isTelegram.mockReturnValue(true);
    expect(initTelegram()).toBe(true);
    expect(window.location.hash).toBe('#/');
  });

  it('stays in Telegram, with its storage, when one part of the client cannot be mounted', () => {
    isTelegram.mockReturnValue(true);
    vi.mocked(miniApp.ready).mockClear();
    vi.mocked(backButton.mount).mockImplementationOnce(() => {
      throw new Error('no back button');
    });
    expect(initTelegram()).toBe(true);
    // Telegram keeps its loader on screen until ready() comes.
    expect(miniApp.ready).toHaveBeenCalled();
  });

  it("paints Telegram's header and background in the page colour and mounts its settings item", () => {
    isTelegram.mockReturnValue(true);
    initTelegram();
    expect(miniApp.setHeaderColor.ifAvailable).toHaveBeenCalledWith('secondary_bg_color');
    expect(miniApp.setBgColor.ifAvailable).toHaveBeenCalledWith('secondary_bg_color');
    expect(miniApp.setBottomBarColor.ifAvailable).toHaveBeenCalledWith('bottom_bar_bg_color');
    expect(settingsButton.mount).toHaveBeenCalled();
    expect(swipeBehavior.mount).toHaveBeenCalled();
  });

  it('opens the screen a startapp link asks for', () => {
    isTelegram.mockReturnValue(true);
    vi.mocked(retrieveLaunchParams).mockReturnValueOnce({ tgWebAppStartParam: 'mission_side-job' } as never);
    initTelegram();
    expect(window.location.hash).toBe('#/mission/side-job');
  });

  it('opens on the start for a startapp link this build does not know', () => {
    isTelegram.mockReturnValue(true);
    vi.mocked(retrieveLaunchParams).mockReturnValueOnce({ tgWebAppStartParam: 'trophy_gold' } as never);
    initTelegram();
    expect(window.location.hash).toBe('#/');
  });

  it('opens on the start for an empty startapp link', () => {
    isTelegram.mockReturnValue(true);
    vi.mocked(retrieveLaunchParams).mockReturnValueOnce({ tgWebAppStartParam: '' } as never);
    initTelegram();
    expect(window.location.hash).toBe('#/');
  });

  it('opens on the start when the launch parameters cannot be read', () => {
    isTelegram.mockReturnValue(true);
    vi.mocked(retrieveLaunchParams).mockImplementationOnce(() => {
      throw new Error('no launch parameters');
    });
    expect(initTelegram()).toBe(true);
    expect(window.location.hash).toBe('#/');
  });

  it('keeps an app address that Telegram reopened', () => {
    isTelegram.mockReturnValue(true);
    window.history.replaceState(null, '', '/#/topic/money');
    initTelegram();
    expect(window.location.hash).toBe('#/topic/money');
  });

  it('falls back to a web page with a clean address when the SDK refuses to start', () => {
    isTelegram.mockReturnValue(true);
    vi.mocked(init).mockImplementation(() => {
      throw new Error('unknown environment');
    });
    expect(initTelegram()).toBe(false);
    expect(window.location.hash).toBe('#/');
  });

  it('opens a plain web page with launch parameters it cannot use on the guide start, without the SDK', () => {
    isTelegram.mockReturnValue(false);
    expect(initTelegram()).toBe(false);
    expect(window.location.hash).toBe('#/');
    expect(init).not.toHaveBeenCalled();
  });
});
