import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { installFakeBundleServer } from '../test/fakeBundleServer';
import { renderAppAt } from '../test/renderAppAt';

describe('game settings', () => {
  beforeEach(() => {
    installFakeBundleServer();
  });

  it('names where a setting is, its default, what we suggest, why and whom it suits', async () => {
    renderAppAt('/game-settings');
    const scheme = (await screen.findByRole('region', { name: 'Control Scheme' })) as HTMLElement;
    const terms = within(scheme)
      .getAllByRole('term')
      .map((term) => term.textContent);
    const values = within(scheme)
      .getAllByRole('definition')
      .map((value) => value.textContent);
    expect(terms.map((term, index) => `${term}: ${values[index]}`)).toEqual([
      'Где в меню: Settings > Control Scheme',
      'По умолчанию: Default',
      'Советуем: Classic',
      'Почему: Бег на кресте, как в прошлых GTA.',
      'Кому подходит: Тем, кто привык к прошлым GTA',
    ]);
  });

  it('says a switch in words and keeps the default when there is nothing to suggest', async () => {
    renderAppAt('/game-settings');
    const read = async (name: string) => {
      const region = (await screen.findByRole('region', { name })) as HTMLElement;
      const terms = within(region)
        .getAllByRole('term')
        .map((term) => term.textContent);
      const values = within(region)
        .getAllByRole('definition')
        .map((value) => value.textContent);
      return terms.map((term, index) => `${term}: ${values[index]}`);
    };
    expect(await read('Adaptive Speed Limiter')).toEqual([
      'Где в меню: Gameplay > Adaptive Speed Limiter',
      'По умолчанию: вкл',
      'Советуем: оставить как есть',
    ]);
    expect((await read('Aircraft Movement')).slice(1, 3)).toEqual(['По умолчанию: вкл', 'Советуем: выкл']);
  });

  it('marks a disputed setting and leaves out the audience line when it suits everyone', async () => {
    renderAppAt('/game-settings');
    const blur = (await screen.findByRole('region', { name: 'Motion Blur Strength' })) as HTMLElement;
    expect(within(blur).getByRole('list', { name: 'Пометки' })).toHaveTextContent('Спорный');
    expect(within(blur).queryByText('Кому подходит')).not.toBeInTheDocument();
    const limiter = screen.getByRole('region', { name: 'Adaptive Speed Limiter' });
    expect(within(limiter).queryByRole('list', { name: 'Пометки' })).not.toBeInTheDocument();
  });
});
