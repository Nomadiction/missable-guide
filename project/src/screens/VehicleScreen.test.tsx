import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { LOCATIONS_KEY } from '../libs/progress/constants/progressKey';
import { SETTINGS_KEY } from '../libs/settings/constants/settingsKey';
import { installFakeBundleServer } from '../test/fakeBundleServer';
import { CHAPTER_TWO } from '../test/fixtures/settingsFixture';
import { createMemoryStorage } from '../test/memoryStorage';
import { renderAppAt } from '../test/renderAppAt';

describe('vehicles', () => {
  beforeEach(() => {
    installFakeBundleServer();
  });

  it('lists the vehicles from the vehicles group, a later one without its name', async () => {
    const { user } = renderAppAt('/group/vehicles');
    await user.click(await screen.findByRole('link', { name: 'Машины' }));
    const list = await screen.findByRole('list', { name: 'Машины' });
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((row) => row.textContent),
    ).toEqual([
      'Declasse Runner Машина',
      'Shitzu Club Мотоцикл',
      'Машина из финала 1',
      'Машина из сюжета, откроется с главы 3.',
    ]);
    expect(screen.queryByText(/Вертолёт третьей главы|Лодка из финала/)).not.toBeInTheDocument();
  });

  it('shows what is known of a vehicle, where it stands and its facts', async () => {
    renderAppAt('/vehicle/dock-runner');
    expect(await screen.findByRole('heading', { level: 1, name: 'Declasse Runner' })).toBeInTheDocument();
    expect(screen.getByText('$5 000')).toBeInTheDocument();
    const places = screen.getByRole('list', { name: 'Где стоит' });
    expect(within(places).getByText('Машина у дока')).toBeInTheDocument();
    expect(screen.getByText('Машина из миссии пропадает после главы.')).toBeInTheDocument();
  });

  it('shows only the points of this vehicle', async () => {
    renderAppAt('/vehicle/club-bike');
    expect(await screen.findByRole('heading', { level: 1, name: 'Shitzu Club' })).toBeInTheDocument();
    const places = screen.getByRole('list', { name: 'Где стоит' });
    expect(within(places).getByText('Байк у клуба')).toBeInTheDocument();
    expect(within(places).queryByText('Машина у дока')).not.toBeInTheDocument();
  });

  it('keeps a vehicle of a later chapter closed when opened by its address', async () => {
    renderAppAt('/vehicle/late-heli');
    expect(await screen.findByRole('heading', { level: 1, name: 'Машина из сюжета' })).toBeInTheDocument();
    expect(screen.getByText('Сюжетное, откроется с главы 3.')).toBeInTheDocument();
    expect(screen.queryByText(/Вертолёт третьей главы/)).not.toBeInTheDocument();
  });

  it('opens a vehicle of the finale only by a tap, and only then names it', async () => {
    const { user } = renderAppAt('/vehicle/finale-boat', { language: 'ru', chapter: 'done', spoilerMode: 'all' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Машина из сюжета' })).toBeInTheDocument();
    expect(screen.queryByText('Лодка из финала')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Показать спойлер 1' }));
    expect(screen.getByRole('heading', { name: 'Лодка из финала' })).toBeInTheDocument();
  });

  it('says a vehicle id it does not know is not found', async () => {
    renderAppAt('/vehicle/nowhere');
    expect(await screen.findByRole('heading', { level: 1, name: 'Такой страницы нет' })).toBeInTheDocument();
  });

  it('says why its points have no ticks when the marks could not be read', async () => {
    const stored = createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO) });
    const storage = {
      ...stored,
      getItem: (key: string) => (key === LOCATIONS_KEY ? Promise.reject(new Error('offline')) : stored.getItem(key)),
    };
    renderAppAt('/vehicle/dock-runner', CHAPTER_TWO, storage);
    expect(await screen.findByText(/Не удалось прочитать ваши отметки/)).toBeInTheDocument();
  });
});
