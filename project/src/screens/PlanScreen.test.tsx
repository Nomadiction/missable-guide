import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { FACTS_KEY, PROGRESS_KEY } from '../libs/progress/constants/progressKey';
import { SETTINGS_KEY } from '../libs/settings/constants/settingsKey';
import { TROPHY_TOPIC_ID } from '../modules/progress/constants/planTopics';
import { installFakeBundleServer, type FakeBundleServer } from '../test/fakeBundleServer';
import { buildGuide } from '../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../test/fixtures/settingsFixture';
import { createMemoryStorage } from '../test/memoryStorage';
import { renderAppAt } from '../test/renderAppAt';

function openPlan(stored: Record<string, string> = {}, settings = CHAPTER_TWO) {
  return renderAppAt('/plan', settings, createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(settings), ...stored }));
}

const findRows = async (name: string) =>
  within(await screen.findByRole('list', { name }))
    .getAllByRole('listitem')
    .map((row) => row.textContent);

describe('plan', () => {
  let server: FakeBundleServer;

  beforeEach(() => {
    server = installFakeBundleServer();
    server.guides = [
      buildGuide(),
      buildGuide({
        id: 'cards-trophy',
        topic: TROPHY_TOPIC_ID,
        title: 'Соберите три набора',
        mark: { kind: 'fact', id: 'safe-buy' },
      }),
    ];
  });

  it('counts what is left chapter by chapter and names no chapter the player has not reached', async () => {
    openPlan();
    const [first, second, ...later] = await findRows('Успеть до конца главы');
    expect(first).toContain('Глава 1: название');
    expect(second).toMatch(/^Глава 2: название Осталось \d+$/);
    expect(later).toEqual(['Следующие главы появятся здесь, когда вы до них дойдёте.']);
  });

  it('drops a trophy guide from the list on its tick', async () => {
    const { user } = openPlan();
    const readLeft = async () => Number((await findRows('Успеть до конца главы'))[1]?.match(/\d+$/)?.[0]);
    expect(await readLeft()).toBe(3);
    await user.click(screen.getByRole('button', { name: 'Готово' }));
    await waitFor(() => expect(screen.queryByRole('list', { name: 'Трофеи по шагам' })).not.toBeInTheDocument());
  });

  it('leads to every open collection, in sets where 100% asks for sets, and only counts the finished', async () => {
    openPlan({ [PROGRESS_KEY]: JSON.stringify({ flamingos: 100, 'cards-red': 24 }) });
    expect(await findRows('Собрать для 100%')).toEqual(['Карты Остался 1 набор']);
    expect(screen.getByRole('link', { name: /^Карты/ })).toHaveAttribute('href', '/progress?open=cards');
    expect(screen.getByText('Уже собрано коллекций: 1 из 2.')).toBeInTheDocument();
  });

  it('lists the trophy guides still to do', async () => {
    openPlan();
    const guides = within(await screen.findByRole('list', { name: 'Трофеи по шагам' }));
    expect(guides.getAllByRole('link').map((link) => link.textContent)).toEqual(['Соберите три набора']);
    cleanup();
    openPlan({ [FACTS_KEY]: '["safe-buy"]' });
    expect(await screen.findByRole('list', { name: 'Собрать для 100%' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Трофеи по шагам' })).not.toBeInTheDocument();
  });
});
