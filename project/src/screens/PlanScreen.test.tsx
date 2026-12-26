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
        // Opens a chapter later than the player of these tests is in.
        when: { text: 'После поздней работы.', facts: ['safe-buy'], after: 'late-job' },
      }),
    ];
  });

  it('starts with what can be done right now, each only once on the screen', async () => {
    const { user } = openPlan({}, { ...CHAPTER_TWO, chapter: 'done' });
    const now = within(await screen.findByRole('list', { name: 'Можно сделать сейчас' }));
    expect(now.getAllByRole('link').map((link) => link.textContent)).toEqual(['Соберите три набора']);
    expect(screen.queryByRole('list', { name: 'Трофеи по шагам' })).not.toBeInTheDocument();
    // The ticked card keeps its place and the focus, so a second tap does not land on the card after it.
    const done = now.getByRole('button', { name: 'Готово' });
    await user.click(done);
    await waitFor(() => expect(done).toHaveAttribute('aria-pressed', 'true'));
    expect(done).toHaveFocus();
  });

  it('does not promise anything for right now when there is nothing', async () => {
    server.guides = [];
    openPlan();
    expect(await screen.findByText(/^Сначала то, что пропадёт вместе с главой/)).toBeInTheDocument();
    expect(screen.queryByText(/прямо сейчас/)).not.toBeInTheDocument();
  });

  it('counts what is left chapter by chapter and names no chapter the player has not reached', async () => {
    openPlan();
    // The chapter the player is in comes first: only there is something still to be in time for.
    const [current, past, ...later] = await findRows('Успеть до конца главы');
    expect(current).toMatch(/^Глава 2: название Осталось \d+$/);
    expect(past).toMatch(/^Глава 1: название Всё сделано$/);
    expect(later).toEqual(['Следующие главы появятся здесь, когда вы до них дойдёте.']);
  });

  it('says what was not done in a past chapter instead of what is left', async () => {
    openPlan({}, { ...CHAPTER_TWO, chapter: 3 });
    const rows = await findRows('Успеть до конца главы');
    expect(rows).toContain('Глава 2: название Не сделано 3');
  });

  it('puts what was left behind in the chapters at the end once the story is over', async () => {
    openPlan({}, { ...CHAPTER_TWO, chapter: 'done' });
    // Chapter 1 has nothing left behind, so it is not in the list.
    expect(await findRows('Не сделано в главах')).toEqual(['Глава 2: название Не сделано 3']);
    const headings = screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent);
    expect(headings).toEqual(['Можно сделать сейчас', 'Собрать для 100%', 'Не сделано в главах']);
    expect(screen.getByText(/потом коллекции и трофеи/)).toBeInTheDocument();
  });

  it('keeps a ticked trophy guide in its place', async () => {
    const { user } = openPlan();
    const readLeft = async () => Number((await findRows('Успеть до конца главы'))[0]?.match(/\d+$/)?.[0]);
    expect(await readLeft()).toBe(3);
    const guides = within(screen.getByRole('list', { name: 'Трофеи по шагам' }));
    const done = guides.getByRole('button', { name: 'Готово' });
    await user.click(done);
    await waitFor(() => expect(done).toHaveAttribute('aria-pressed', 'true'));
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
