import { isTMA, retrieveLaunchParams } from '@tma.js/sdk-react';
import { describe, expect, it, vi } from 'vitest';

import { readTelegramLanguage } from './readTelegramLanguage';

vi.mock('@tma.js/sdk-react', () => ({ isTMA: vi.fn(), retrieveLaunchParams: vi.fn() }));

// isTMA has a promise overload too. The app calls the synchronous one.
const isTelegram = vi.mocked(isTMA as () => boolean);

describe('readTelegramLanguage', () => {
  it('reads the language of the Telegram user', () => {
    isTelegram.mockReturnValue(true);
    vi.mocked(retrieveLaunchParams).mockReturnValue({
      tgWebAppData: { user: { language_code: 'ru' } },
    } as unknown as ReturnType<typeof retrieveLaunchParams>);
    expect(readTelegramLanguage()).toBe('ru');
  });

  it('leaves the choice to the browser when the launch parameters do not parse', () => {
    isTelegram.mockReturnValue(true);
    vi.mocked(retrieveLaunchParams).mockImplementation(() => {
      throw new Error('unable to parse');
    });
    expect(readTelegramLanguage()).toBeNull();
  });
});
