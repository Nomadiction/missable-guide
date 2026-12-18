import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { STRINGS } from '../i18n/constants/strings';
import { ExternalLink } from './ExternalLink';
import { openOutside } from './openOutside';

vi.mock('./openOutside', () => ({ openOutside: vi.fn() }));
vi.mock('../i18n/useStrings', () => ({ useStrings: () => STRINGS.ru }));

const PAGE = 'https://support.rockstargames.test/notes';

describe('ExternalLink', () => {
  beforeEach(() => {
    vi.mocked(openOutside).mockReset();
  });

  it('lets the Telegram client open the page and keeps the browser from opening it again', () => {
    vi.mocked(openOutside).mockReturnValue(true);
    render(<ExternalLink href={PAGE}>заметки</ExternalLink>);
    const followed = fireEvent.click(screen.getByRole('link', { name: 'заметки (откроется в браузере)' }));
    expect(openOutside).toHaveBeenCalledWith(PAGE);
    expect(followed).toBe(false);
  });

  it('works as a plain link outside Telegram and tells nothing to the other site', () => {
    vi.mocked(openOutside).mockReturnValue(false);
    render(<ExternalLink href={PAGE}>заметки</ExternalLink>);
    const link = screen.getByRole('link', { name: 'заметки (откроется в браузере)' });
    expect(link).toHaveAttribute('rel', 'noreferrer');
    expect(fireEvent.click(link)).toBe(true);
  });
});
