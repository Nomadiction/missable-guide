import { openTelegramLink } from '@tma.js/sdk-react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { openInTelegram } from './openInTelegram';

vi.mock('@tma.js/sdk-react', () => ({
  openTelegramLink: Object.assign(vi.fn(), { isAvailable: vi.fn() }),
}));

const URL_TO_OPEN = 'https://t.me/stashowner';

describe('openInTelegram', () => {
  beforeEach(() => {
    vi.mocked(openTelegramLink).mockClear();
  });

  it('hands the link to the Telegram client when it can take it', () => {
    vi.mocked(openTelegramLink.isAvailable).mockReturnValue(true);
    expect(openInTelegram(URL_TO_OPEN)).toBe(true);
    expect(openTelegramLink).toHaveBeenCalledWith(URL_TO_OPEN);
  });

  it('leaves the link to the browser outside Telegram', () => {
    vi.mocked(openTelegramLink.isAvailable).mockReturnValue(false);
    expect(openInTelegram(URL_TO_OPEN)).toBe(false);
    expect(openTelegramLink).not.toHaveBeenCalled();
  });
});
