import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BOOKMARKS_KEY } from '../libs/bookmarks/constants/bookmarksKey';
import { SETTINGS_KEY } from '../libs/settings/constants/settingsKey';
import { StaleCopyError } from '../libs/storage/StaleCopyError';
import { installFakeBundleServer, type FakeBundleServer } from '../test/fakeBundleServer';
import { CHAPTER_TWO } from '../test/fixtures/settingsFixture';
import { createMemoryStorage } from '../test/memoryStorage';
import { renderAppAt } from '../test/renderAppAt';
import { tapFeedback } from '../libs/telegram/tapFeedback';

// jsdom has no haptics, so the test checks that a tap asks Telegram for the tick.
vi.mock('../libs/telegram/tapFeedback', () => ({ tapFeedback: vi.fn() }));

function buildStorage(bookmarks?: string) {
  return createMemoryStorage({
    [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO),
    ...(bookmarks === undefined ? {} : { [BOOKMARKS_KEY]: bookmarks }),
  });
}

function findFactCard(text: string): HTMLElement {
  const card = screen.getByText(text).closest('article');
  if (!card) {
    throw new Error(`no card around ${text}`);
  }
  return card;
}

describe('bookmarks', () => {
  let server: FakeBundleServer;
  beforeEach(() => {
    vi.clearAllMocks();
    server = installFakeBundleServer();
  });

  it('bookmarks a fact from its card, stores it and lists it on the bookmarks screen', async () => {
    const storage = buildStorage();
    const { router, user } = renderAppAt('/topic/money-ch2', CHAPTER_TWO, storage);
    await screen.findByText('Квартиру лучше купить до третьей главы.');
    const toggle = within(findFactCard('Квартиру лучше купить до третьей главы.')).getByRole('button', {
      name: 'В закладки',
    });
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(JSON.parse(storage.values.get(BOOKMARKS_KEY) ?? '{}')).toEqual({ facts: ['safe-buy'], missions: [] });
    expect(tapFeedback).toHaveBeenCalledTimes(1);
    await router.navigate('/bookmarks');
    const facts = await screen.findByRole('region', { name: 'Факты' });
    expect(within(facts).getByText('Квартиру лучше купить до третьей главы.')).toBeInTheDocument();
  });

  it('bookmarks a mission from its screen and lists it with its done mark', async () => {
    const storage = buildStorage();
    const { router, user } = renderAppAt('/mission/side-job', CHAPTER_TWO, storage);
    await user.click(await screen.findByRole('button', { name: 'Миссию в закладки' }));
    await router.navigate('/bookmarks');
    expect(await screen.findByRole('link', { name: /^Подработка у Кирка/ })).toBeInTheDocument();
  });

  it('removes a bookmark on a second tap', async () => {
    const storage = buildStorage('{"facts":["safe-buy"],"missions":[]}');
    const { user } = renderAppAt('/topic/money-ch2', CHAPTER_TWO, storage);
    await screen.findByText('Квартиру лучше купить до третьей главы.');
    const toggle = within(findFactCard('Квартиру лучше купить до третьей главы.')).getByRole('button', {
      name: 'В закладки',
    });
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(JSON.parse(storage.values.get(BOOKMARKS_KEY) ?? '{}')).toEqual({ facts: [], missions: [] });
  });

  it('moves focus to the screen title when a bookmark is removed on the bookmarks screen', async () => {
    const storage = buildStorage('{"facts":["safe-buy"],"missions":[]}');
    const { user } = renderAppAt('/bookmarks', CHAPTER_TWO, storage);
    await screen.findByText('Квартиру лучше купить до третьей главы.');
    await user.click(screen.getByRole('button', { name: 'В закладки' }));
    // The card and its button are gone, so without a new target focus would fall back to the page itself.
    expect(screen.getByRole('heading', { level: 1, name: 'Закладки' })).toHaveFocus();
  });

  it('refuses a bookmark that would not fit in one Telegram value and says why', async () => {
    // Filled to a few characters under the limit, so the next id crosses it.
    const filler: string[] = [];
    while (JSON.stringify({ facts: filler, missions: [] }).length < 4090) {
      filler.push(`f${filler.length}`);
    }
    const stored = JSON.stringify({ facts: filler, missions: [] });
    const storage = buildStorage(stored);
    const { user } = renderAppAt('/topic/money-ch2', CHAPTER_TWO, storage);
    await screen.findByText('Квартиру лучше купить до третьей главы.');
    const card = findFactCard('Квартиру лучше купить до третьей главы.');
    await user.click(within(card).getByRole('button', { name: 'В закладки' }));
    expect(within(card).getByRole('button', { name: 'В закладки' })).toHaveAttribute('aria-pressed', 'false');
    expect(within(card).getByRole('status')).toHaveTextContent(/Закладок слишком много/);
    expect(tapFeedback).not.toHaveBeenCalled();
    expect(storage.values.get(BOOKMARKS_KEY)).toBe(stored);
  });

  it('offers no bookmark button while the bookmarks could not be read, and a retry on their screen', async () => {
    const stored = buildStorage();
    const storage = {
      ...stored,
      getItem: (key: string) => (key === BOOKMARKS_KEY ? Promise.reject(new Error('offline')) : stored.getItem(key)),
    };
    const { router } = renderAppAt('/topic/money-ch2', CHAPTER_TWO, storage);
    await screen.findByText('Квартиру лучше купить до третьей главы.');
    expect(screen.queryByRole('button', { name: 'В закладки' })).not.toBeInTheDocument();
    await router.navigate('/bookmarks');
    expect(
      await screen.findByText('Не получилось прочитать закладки. Они не потеряны, попробуйте ещё раз.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument();
  });

  it('keeps a bookmarked fact of a later chapter closed and counts a bookmark gone from the guide', async () => {
    renderAppAt('/bookmarks', CHAPTER_TWO, buildStorage('{"facts":["late-twist","removed-fact"],"missions":[]}'));
    expect(await screen.findByRole('region', { name: 'Факты' })).toBeInTheDocument();
    expect(screen.queryByText('Сюжетный поворот третьей главы.')).not.toBeInTheDocument();
    expect(
      screen.getByText('Больше нет в справочнике: 1 закладка. Запись перепроверяют, убрали или переименовали.'),
    ).toBeInTheDocument();
  });

  it('forgets the bookmarks gone from the guide and keeps the rest', async () => {
    const storage = buildStorage('{"facts":["safe-buy","removed-fact"],"missions":["removed-mission"]}');
    const { user } = renderAppAt('/bookmarks', CHAPTER_TWO, storage);
    await user.click(await screen.findByRole('button', { name: 'Убрать пропавшие из закладок' }));
    expect(JSON.parse(storage.values.get(BOOKMARKS_KEY) ?? '{}')).toEqual({ facts: ['safe-buy'], missions: [] });
    expect(screen.queryByText(/Больше нет в справочнике/)).not.toBeInTheDocument();
  });

  it('moves a mission bookmark to the new id of a renamed mission', async () => {
    server.manifest = { ...server.manifest, replacements: [{ kind: 'missions', old: 'kirk-job', new: 'side-job' }] };
    const storage = buildStorage('{"facts":[],"missions":["kirk-job"]}');
    renderAppAt('/bookmarks', CHAPTER_TWO, storage);
    expect(await screen.findByRole('link', { name: /^Подработка у Кирка/ })).toBeInTheDocument();
    expect(JSON.parse(storage.values.get(BOOKMARKS_KEY) ?? '{}')).toEqual({ facts: [], missions: ['side-job'] });
  });

  it('shows a moved mission bookmark as pressed on the screen of the renamed mission', async () => {
    server.manifest = { ...server.manifest, replacements: [{ kind: 'missions', old: 'kirk-job', new: 'side-job' }] };
    renderAppAt('/mission/side-job', CHAPTER_TWO, buildStorage('{"facts":[],"missions":["kirk-job"]}'));
    const toggle = await screen.findByRole('button', { name: 'Миссию в закладки' });
    await waitFor(() => expect(toggle).toHaveAttribute('aria-pressed', 'true'));
  });

  it('says on the screen where the tap was that a bookmark was not saved, and saves it on retry', async () => {
    const stored = buildStorage();
    let isOffline = true;
    const storage = {
      ...stored,
      setItem: (key: string, value: string) =>
        isOffline && key === BOOKMARKS_KEY ? Promise.reject(new Error('offline')) : stored.setItem(key, value),
    };
    const { user } = renderAppAt('/topic/money-ch2', CHAPTER_TWO, storage);
    await screen.findByText('Квартиру лучше купить до третьей главы.');
    await user.click(
      within(findFactCard('Квартиру лучше купить до третьей главы.')).getByRole('button', { name: 'В закладки' }),
    );
    expect(await screen.findByText('Закладки не сохранились, попробуйте ещё раз.')).toBeInTheDocument();
    isOffline = false;
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    await waitFor(() =>
      expect(screen.queryByText('Закладки не сохранились, попробуйте ещё раз.')).not.toBeInTheDocument(),
    );
    expect(JSON.parse(stored.values.get(BOOKMARKS_KEY) ?? '{}')).toEqual({ facts: ['safe-buy'], missions: [] });
  });

  it('says a bookmark was dropped for the bookmarks of another device until the next one is saved', async () => {
    const stored = buildStorage();
    let otherDeviceWrote = false;
    const storage = {
      ...stored,
      // As the device copy does: the other device bookmarked a mission first, so the first save here is refused.
      setItem: async (key: string, value: string) => {
        if (key === BOOKMARKS_KEY && !otherDeviceWrote) {
          otherDeviceWrote = true;
          stored.values.set(key, '{"facts":[],"missions":["kirk-job"]}');
          throw new StaleCopyError(key);
        }
        return stored.setItem(key, value);
      },
    };
    const { user } = renderAppAt('/topic/money-ch2', CHAPTER_TWO, storage);
    const notice = 'Закладки изменились на другом устройстве, последнее действие не сохранено.';
    const fact = 'Квартиру лучше купить до третьей главы.';
    await screen.findByText(fact);
    await user.click(within(findFactCard(fact)).getByRole('button', { name: 'В закладки' }));
    expect(await screen.findByText(notice)).toBeInTheDocument();
    const toggle = await waitFor(() => within(findFactCard(fact)).getByRole('button', { name: 'В закладки' }));
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await user.click(toggle);
    await waitFor(() =>
      expect(JSON.parse(stored.values.get(BOOKMARKS_KEY) ?? '{}')).toEqual({
        facts: ['safe-buy'],
        missions: ['kirk-job'],
      }),
    );
    expect(screen.queryByText(notice)).not.toBeInTheDocument();
  });

  it('hides the note about bookmarks of another device once the player dismisses it', async () => {
    const stored = buildStorage();
    const storage = {
      ...stored,
      setItem: async (key: string) => {
        throw new StaleCopyError(key);
      },
    };
    const { user } = renderAppAt('/topic/money-ch2', CHAPTER_TWO, storage);
    const fact = 'Квартиру лучше купить до третьей главы.';
    await screen.findByText(fact);
    await user.click(within(findFactCard(fact)).getByRole('button', { name: 'В закладки' }));
    const notice = 'Закладки изменились на другом устройстве, последнее действие не сохранено.';
    expect(await screen.findByText(notice)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Понятно' }));
    expect(screen.queryByText(notice)).not.toBeInTheDocument();
  });

  it('tells each bookmark button apart by the fact it marks', async () => {
    renderAppAt('/topic/money-ch2', CHAPTER_TWO, buildStorage());
    await screen.findByText('Квартиру лучше купить до третьей главы.');
    const card = findFactCard('Квартиру лучше купить до третьей главы.');
    expect(within(card).getByRole('button', { name: 'В закладки' })).toHaveAccessibleDescription(
      'Квартиру лучше купить до третьей главы.',
    );
  });

  it('says there are none yet and leads here from the progress screen with the count', async () => {
    // The gone fact is not counted: the row shows as many as the screen lists.
    const { user } = renderAppAt(
      '/progress',
      CHAPTER_TWO,
      buildStorage('{"facts":["removed-fact"],"missions":["side-job"]}'),
    );
    await user.click(await screen.findByRole('link', { name: 'Закладки 1' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Закладки' })).toBeInTheDocument();
    expect(screen.queryByText('Закладок пока нет.')).not.toBeInTheDocument();
  });

  it('says there are no bookmarks yet', async () => {
    renderAppAt('/bookmarks', CHAPTER_TWO, buildStorage());
    expect(await screen.findByText('Закладок пока нет.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Открыть темы' })).toHaveAttribute('href', '/reference');
  });
});
