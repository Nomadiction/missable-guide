import { swipeBehavior } from '@tma.js/sdk-react';
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useHoldTelegramVerticalSwipes } from './useHoldTelegramVerticalSwipes';

vi.mock('@tma.js/sdk-react', () => ({
  swipeBehavior: { disableVertical: { ifAvailable: vi.fn() }, enableVertical: { ifAvailable: vi.fn() } },
}));

describe('useHoldTelegramVerticalSwipes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('keeps a downward drag on the map while it is on screen and gives it back to Telegram on leaving', () => {
    const { unmount } = renderHook(() => useHoldTelegramVerticalSwipes());
    expect(swipeBehavior.disableVertical.ifAvailable).toHaveBeenCalledTimes(1);
    expect(swipeBehavior.enableVertical.ifAvailable).not.toHaveBeenCalled();
    unmount();
    expect(swipeBehavior.enableVertical.ifAvailable).toHaveBeenCalledTimes(1);
  });

  it('leaves the map working when the client refuses the setting', () => {
    vi.mocked(swipeBehavior.disableVertical.ifAvailable).mockImplementation(() => {
      throw new Error('not mounted');
    });
    expect(() => renderHook(() => useHoldTelegramVerticalSwipes())).not.toThrow();
  });
});
