import { openLink } from '@tma.js/sdk-react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { openOutside } from './openOutside';

vi.mock('@tma.js/sdk-react', () => ({
  openLink: Object.assign(vi.fn(), { isAvailable: vi.fn() }),
}));

const URL_TO_OPEN = 'https://support.rockstargames.test/notes';

describe('openOutside', () => {
  beforeEach(() => {
    vi.mocked(openLink).mockClear();
  });

  it('hands the page to the Telegram client when it can take it', () => {
    vi.mocked(openLink.isAvailable).mockReturnValue(true);
    expect(openOutside(URL_TO_OPEN)).toBe(true);
    expect(openLink).toHaveBeenCalledWith(URL_TO_OPEN);
  });

  it('leaves the page to the browser outside Telegram', () => {
    vi.mocked(openLink.isAvailable).mockReturnValue(false);
    expect(openOutside(URL_TO_OPEN)).toBe(false);
    expect(openLink).not.toHaveBeenCalled();
  });
});
