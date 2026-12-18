import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { installFakeBundleServer } from '../test/fakeBundleServer';
import { renderAppAt } from '../test/renderAppAt';

describe('about page', () => {
  beforeEach(() => {
    installFakeBundleServer();
  });

  it('carries the unofficial mark, the privacy policy with its contact and date, and the licences', async () => {
    renderAppAt('/settings/about');
    expect(await screen.findByText(/Не связан с Rockstar Games и Take\u2011Two Interactive/)).toBeInTheDocument();
    const privacy = screen.getByRole('region', { name: 'Политика приватности' });
    expect(privacy).toHaveTextContent('Вопросы: @stashowner. Дата редакции: 18 декабря 2026 г.');
    expect(screen.getByRole('link', { name: '@stashowner' })).toHaveAttribute('href', 'https://t.me/stashowner');
    expect(screen.getByRole('region', { name: 'Лицензии' })).toHaveTextContent('MIT');
  });

  it('opens from the settings screen', async () => {
    const { user } = renderAppAt('/settings');
    await user.click(await screen.findByRole('link', { name: 'О проекте' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'О проекте' })).toBeInTheDocument();
  });
});
