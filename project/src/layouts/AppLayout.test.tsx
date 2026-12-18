import { act, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useTelegramBackButton } from '../libs/telegram/useTelegramBackButton';
import { installFakeBundleServer } from '../test/fakeBundleServer';
import { renderAppAt } from '../test/renderAppAt';

vi.mock('../libs/telegram/useTelegramBackButton', () => ({ useTelegramBackButton: vi.fn() }));

const lastBackButton = () => vi.mocked(useTelegramBackButton).mock.lastCall ?? [];

describe('Telegram back button', () => {
  beforeEach(() => {
    installFakeBundleServer();
    vi.mocked(useTelegramBackButton).mockClear();
  });

  it('is hidden at home, where there is nowhere to go back to', async () => {
    renderAppAt('/');
    await screen.findByRole('heading', { level: 1, name: 'Глава 2: название' });
    expect(lastBackButton()[0]).toBe(false);
  });

  it('is shown in the guide and leads home when the app was opened right there', async () => {
    const { router } = renderAppAt('/reference');
    await screen.findByRole('heading', { level: 1, name: 'Темы' });
    expect(lastBackButton()[0]).toBe(true);
    act(() => lastBackButton()[1]?.());
    expect(await screen.findByRole('heading', { level: 1, name: 'Глава 2: название' })).toBeInTheDocument();
    expect(router.state.historyAction).toBe('REPLACE');
  });
});

describe('section tabs', () => {
  beforeEach(() => {
    installFakeBundleServer();
  });

  it('lead to the four sections and mark the one on screen', async () => {
    renderAppAt('/map');
    await screen.findByRole('heading', { level: 1, name: 'Карта' });
    const tabs = within(screen.getByRole('navigation', { name: 'Разделы' })).getAllByRole('link');
    expect(tabs.map((tab) => [tab.textContent, tab.getAttribute('href')])).toEqual([
      ['Глава', '/'],
      ['Карта', '/map'],
      ['Темы', '/reference'],
      ['Прогресс', '/progress'],
    ]);
    expect(tabs.filter((tab) => tab.getAttribute('aria-current') === 'page').map((tab) => tab.textContent)).toEqual([
      'Карта',
    ]);
  });

  it('mark the tab a screen opens from: chapter, guide or progress', async () => {
    const current = () =>
      within(screen.getByRole('navigation', { name: 'Разделы' }))
        .getAllByRole('link')
        .filter((tab) => tab.getAttribute('aria-current') === 'page')
        .map((tab) => tab.textContent);
    const { router } = renderAppAt('/mission/opening');
    await screen.findByRole('heading', { level: 1, name: 'Первое дело' });
    expect(current()).toEqual(['Глава']);
    await act(() => router.navigate('/topic/money-ch2'));
    expect(current()).toEqual(['Темы']);
    // Vehicles and endings open from the guide's groups, bookmarks from progress.
    await act(() => router.navigate('/vehicles'));
    expect(current()).toEqual(['Темы']);
    await act(() => router.navigate('/endings'));
    expect(current()).toEqual(['Темы']);
    await act(() => router.navigate('/bookmarks'));
    expect(current()).toEqual(['Прогресс']);
  });

  it('are left out before the first answers, as search and settings are', async () => {
    renderAppAt('/welcome', null);
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });
});
