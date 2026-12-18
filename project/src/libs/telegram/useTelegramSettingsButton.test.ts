import { settingsButton } from '@tma.js/sdk-react';
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useTelegramSettingsButton } from './useTelegramSettingsButton';

const offClick = vi.fn();

vi.mock('@tma.js/sdk-react', () => ({
  settingsButton: { isMounted: vi.fn(), show: vi.fn(), hide: vi.fn(), onClick: vi.fn() },
}));

describe('useTelegramSettingsButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(settingsButton.isMounted).mockReturnValue(true);
    vi.mocked(settingsButton.onClick).mockReturnValue(offClick);
  });

  it("shows Telegram's settings item and opens the settings from it", () => {
    const open = vi.fn();
    renderHook(() => useTelegramSettingsButton(true, open));
    expect(settingsButton.show).toHaveBeenCalled();
    const listener = vi.mocked(settingsButton.onClick).mock.calls[0]?.[0];
    listener?.();
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('hides the item before the first answers and lets go of its listener then and on leaving', () => {
    const { rerender, unmount } = renderHook(({ visible }) => useTelegramSettingsButton(visible, vi.fn()), {
      initialProps: { visible: true },
    });
    rerender({ visible: false });
    expect(offClick).toHaveBeenCalledTimes(1);
    expect(settingsButton.hide).toHaveBeenCalled();
    rerender({ visible: true });
    unmount();
    expect(offClick).toHaveBeenCalledTimes(2);
  });

  it('leaves a client without the item alone', () => {
    vi.mocked(settingsButton.isMounted).mockReturnValue(false);
    renderHook(() => useTelegramSettingsButton(true, vi.fn()));
    expect(settingsButton.show).not.toHaveBeenCalled();
  });
});
