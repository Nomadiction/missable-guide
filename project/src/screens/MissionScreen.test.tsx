import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MISSIONS_KEY } from '../libs/progress/constants/progressKey';
import { SETTINGS_KEY } from '../libs/settings/constants/settingsKey';
import { installFakeBundleServer, type FakeBundleServer } from '../test/fakeBundleServer';
import { buildGuide } from '../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../test/fixtures/settingsFixture';
import { createMemoryStorage } from '../test/memoryStorage';
import { readSharedPath } from '../test/readSharedPath';
import { renderAppAt } from '../test/renderAppAt';
import { tapFeedback } from '../libs/telegram/tapFeedback';

// jsdom has no haptics, so the test checks that a tap asks Telegram for the tick.
vi.mock('../libs/telegram/tapFeedback', () => ({ tapFeedback: vi.fn() }));

describe('mission', () => {
  let server: FakeBundleServer;

  beforeEach(() => {
    vi.clearAllMocks();
    server = installFakeBundleServer();
  });

  it('shows who gives it, what comes first, when it is gone and its facts', async () => {
    renderAppAt('/mission/side-job');
    expect(await screen.findByRole('heading', { level: 1, name: 'Подработка у Кирка' })).toBeInTheDocument();
    const terms = screen.getAllByRole('term').map((term) => term.textContent);
    const values = screen.getAllByRole('definition').map((value) => value.textContent);
    expect(terms.map((term, index) => `${term}: ${values[index]}`)).toEqual([
      'Тип: Strangers & Freaks',
      'Кто даёт: Кирк',
      'Сначала пройти: Первое дело, Сюжетная миссия',
      'Пропадает: С началом миссии Конец второй главы',
    ]);
    expect(screen.getByRole('link', { name: 'Первое дело' })).toHaveAttribute('href', '/mission/opening');
    expect(screen.queryByText('Поздняя работа')).not.toBeInTheDocument();
    expect(screen.getAllByRole('article').map((card) => card.querySelector('p')?.textContent)).toEqual([
      'Кирк звонит только во второй главе.',
      'Квартиру лучше купить до третьей главы.',
      'Подработку Кирка закрывает конец главы.',
    ]);
  });

  it('shares a link that opens the same mission', async () => {
    renderAppAt('/mission/side-job', CHAPTER_TWO);
    await screen.findByRole('link', { name: /^Поделиться/ });
    expect(readSharedPath()).toBe('/mission/side-job');
  });

  it('marks the mission done and stores the mark', async () => {
    const storage = createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO) });
    const { user } = renderAppAt('/mission/side-job', CHAPTER_TWO, storage);
    const done = await screen.findByRole('checkbox', { name: 'Миссия пройдена' });
    expect(done).not.toBeChecked();
    await user.click(done);
    expect(done).toBeChecked();
    expect(tapFeedback).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(storage.values.get(MISSIONS_KEY)).toBe('["side-job"]'));
    await user.click(done);
    await waitFor(() => expect(storage.values.get(MISSIONS_KEY)).toBe('[]'));
  });

  describe('that is a point of no return', () => {
    const findWarning = () => screen.findByText(/^Как начнёте эту миссию/);

    it('says how much is left to do before it, until it is ticked', async () => {
      const { user } = renderAppAt('/mission/finale-2', CHAPTER_TWO);
      expect(await findWarning()).toHaveTextContent(/Не сделано ещё 3 дела\.$/);
      expect(screen.getByRole('link', { name: 'Что ещё успеть' })).toHaveAttribute('href', '/chapter/2');
      await user.click(screen.getByRole('checkbox', { name: 'Миссия пройдена' }));
      expect(screen.queryByText(/^Как начнёте эту миссию/)).not.toBeInTheDocument();
    });

    it('leaves out what is done inside it, and has no link once nothing else is left', async () => {
      server.guides = [buildGuide({ when: { text: 'В ней.', facts: ['ch2-gone'], during: 'finale-2' } })];
      const stored = { [MISSIONS_KEY]: '["side-job","call-back"]', [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO) };
      renderAppAt('/mission/finale-2', CHAPTER_TWO, createMemoryStorage(stored));
      expect(await findWarning()).toHaveTextContent(/Всё, что надо было успеть, вы сделали\.$/);
      expect(screen.queryByRole('link', { name: 'Что ещё успеть' })).not.toBeInTheDocument();
    });

    it.each([
      { name: 'another mission', path: '/mission/side-job', chapter: 2 },
      { name: 'a chapter the player has left', path: '/mission/finale-2', chapter: 3 },
    ])('warns of nothing on $name', async ({ path, chapter }) => {
      renderAppAt(path, { ...CHAPTER_TWO, chapter });
      expect(await screen.findByRole('checkbox', { name: 'Миссия пройдена' })).toBeInTheDocument();
      expect(screen.queryByText(/^Как начнёте эту миссию/)).not.toBeInTheDocument();
    });
  });

  it('offers a retry instead of the mark when the marks could not be read', async () => {
    const stored = createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO) });
    const storage = {
      ...stored,
      getItem: (key: string) => (key === MISSIONS_KEY ? Promise.reject(new Error('offline')) : stored.getItem(key)),
    };
    renderAppAt('/mission/side-job', CHAPTER_TWO, storage);
    expect(await screen.findByRole('button', { name: 'Повторить' })).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('keeps a mission of a later chapter closed when opened by its address', async () => {
    renderAppAt('/mission/late-job');
    expect(await screen.findByRole('heading', { level: 1, name: 'Сюжетная миссия' })).toBeInTheDocument();
    expect(screen.getByText('Сюжетное, откроется с главы 3.')).toBeInTheDocument();
    expect(screen.queryByText('Поздняя работа')).not.toBeInTheDocument();
  });

  it('opens an ending mission only by a tap, and only then names it', async () => {
    const { user } = renderAppAt('/mission/last-stand', { language: 'ru', chapter: 'done', spoilerMode: 'all' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Сюжетная миссия' })).toBeInTheDocument();
    expect(screen.queryByText('Последний бой Кирка')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Показать/ }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Последний бой Кирка' })).toBeInTheDocument();
    expect(screen.getAllByRole('term').map((term) => term.textContent)).toContain('Пропадает');
  });

  it('closes the spoiler again when the player goes from one ending mission to another', async () => {
    const { router, user } = renderAppAt('/mission/last-stand', {
      language: 'ru',
      chapter: 'done',
      spoilerMode: 'all',
    });
    await user.click(await screen.findByRole('button', { name: /Показать/ }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Последний бой Кирка' })).toBeInTheDocument();
    await router.navigate('/mission/last-word');
    expect(await screen.findByRole('button', { name: /Показать/ })).toBeInTheDocument();
    expect(screen.queryByText('Последнее слово')).not.toBeInTheDocument();
  });

  it('offers a way on from a mission that does not exist', async () => {
    renderAppAt('/mission/nothing-here');
    expect(await screen.findByRole('heading', { level: 1, name: 'Такой страницы нет' })).toBeInTheDocument();
  });
});
