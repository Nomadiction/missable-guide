import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { openInTelegram } from './openInTelegram';
import { TelegramLink } from './TelegramLink';

vi.mock('./openInTelegram', () => ({ openInTelegram: vi.fn() }));

const CHAT = 'https://t.me/stashowner';

describe('TelegramLink', () => {
  beforeEach(() => {
    vi.mocked(openInTelegram).mockReset();
  });

  it('lets the Telegram client open the chat and keeps the browser from opening a page', () => {
    vi.mocked(openInTelegram).mockReturnValue(true);
    render(<TelegramLink href={CHAT}>чат</TelegramLink>);
    const followed = fireEvent.click(screen.getByRole('link', { name: 'чат' }));
    expect(openInTelegram).toHaveBeenCalledWith(CHAT);
    expect(followed).toBe(false);
  });

  it('works as a plain link outside Telegram', () => {
    vi.mocked(openInTelegram).mockReturnValue(false);
    render(<TelegramLink href={CHAT}>чат</TelegramLink>);
    const link = screen.getByRole('link', { name: 'чат' });
    expect(link).toHaveAttribute('href', CHAT);
    expect(fireEvent.click(link)).toBe(true);
  });
});
