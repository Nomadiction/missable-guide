import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { installFakeBundleServer } from '../test/fakeBundleServer';
import { renderAppAt } from '../test/renderAppAt';

const readRows = (name: string) =>
  within(screen.getByRole('list', { name }))
    .getAllByRole('listitem')
    .filter((row) => row.parentElement?.getAttribute('aria-label') === name)
    .map((row) => row.textContent);

describe('controls', () => {
  beforeEach(() => {
    installFakeBundleServer();
  });

  it('groups Default bindings by context in the order a player meets them and names each press', async () => {
    renderAppAt('/controls');
    expect(await screen.findByRole('heading', { level: 1, name: 'Управление' })).toBeInTheDocument();
    await screen.findByRole('heading', { level: 2, name: 'Пешком' });
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      'Пешком',
      'С прицелом',
      'Транспорт',
      'Общее',
      'Другое',
      'Откуда эти данные',
    ]);
    expect(readRows('Пешком')).toEqual(['Прыжоккрест']);
    expect(readRows('С прицелом')).toEqual(['Прицелдержатьудерживать L2L2']);
    expect(readRows('Транспорт')).toEqual(['Выйти, не глуша моторСпорныйдваждыдважды треугольник']);
    // A button this build cannot draw stays as the data writes it.
    expect(readRows('Общее')).toEqual(['FocusL3 и R3 вместеL3+R3', 'Новая кнопкаpaddle']);
    expect(readRows('Другое')).toEqual(['Зависнутькрест']);
  });

  it('shows only what Classic changes and keeps the scheme in the address', async () => {
    const { router, user } = renderAppAt('/controls');
    await user.click(await screen.findByLabelText('Classic'));
    expect(router.state.location.search).toBe('?scheme=classic');
    expect(screen.getByText('Здесь только кнопки, которые меняет эта схема. Остальные как в Default.')).toBeVisible();
    expect(readRows('Пешком')).toEqual(['Бегкрест']);
    expect(screen.queryByText('Прыжок')).not.toBeInTheDocument();
  });

  it('is one of three tables the controls group leads with, above its topics', async () => {
    renderAppAt('/group/controls');
    const tables = await screen.findByRole('list', { name: 'Таблицы и списки' });
    expect(
      within(tables)
        .getAllByRole('link')
        .map((link) => `${link.textContent} ${link.getAttribute('href')}`),
    ).toEqual(['Управление /controls', 'Настройки игры /game-settings', 'Чит-коды /cheats']);
    expect(screen.getByRole('link', { name: 'Кнопки и коды 2 факта' })).toBeInTheDocument();
  });

  it('falls back to Default for a scheme this build does not know', async () => {
    renderAppAt('/controls?scheme=left_handed');
    expect(await screen.findByLabelText('Default')).toBeChecked();
  });
});
