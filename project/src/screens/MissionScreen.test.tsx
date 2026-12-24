import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MISSIONS_KEY } from '../libs/progress/constants/progressKey';
import { SETTINGS_KEY } from '../libs/settings/constants/settingsKey';
import { StaleCopyError } from '../libs/storage/StaleCopyError';
import { installFakeBundleServer } from '../test/fakeBundleServer';
import { CHAPTER_TWO } from '../test/fixtures/settingsFixture';
import { createMemoryStorage } from '../test/memoryStorage';
import { readSharedPath } from '../test/readSharedPath';
import { renderAppAt } from '../test/renderAppAt';
import { tapFeedback } from '../libs/telegram/tapFeedback';

// jsdom has no haptics, so the test checks that a tap asks Telegram for the tick.
vi.mock('../libs/telegram/tapFeedback', () => ({ tapFeedback: vi.fn() }));

describe('mission', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installFakeBundleServer();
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

  it('says a done mark was dropped for the marks of another device and shows theirs', async () => {
    const stored = createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO) });
    const storage = {
      ...stored,
      // As the device copy does: the other device marked this mission done first, so this save is refused.
      setItem: async (key: string) => {
        stored.values.set(key, '["side-job"]');
        throw new StaleCopyError(key);
      },
    };
    const { user } = renderAppAt('/mission/side-job', CHAPTER_TWO, storage);
    const done = await screen.findByRole('checkbox', { name: 'Миссия пройдена' });
    await user.click(done);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Отметки изменились на другом устройстве, последнее действие не сохранено.',
    );
    await waitFor(() => expect(done).toBeChecked());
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
