import { act, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PROGRESS_KEY } from '../libs/progress/constants/progressKey';
import { SEARCH_PARAMS } from '../libs/routing/constants/routes';
import { SETTINGS_KEY } from '../libs/settings/constants/settingsKey';
import { StaleCopyError } from '../libs/storage/StaleCopyError';
import { installFakeBundleServer, type FakeBundleServer } from '../test/fakeBundleServer';
import { MAIN_FILE } from '../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../test/fixtures/settingsFixture';
import { pickById } from '../test/pickById';
import { createMemoryStorage } from '../test/memoryStorage';
import { renderAppAt } from '../test/renderAppAt';
import { tapFeedback } from '../libs/telegram/tapFeedback';

// jsdom has no haptics, so the test checks that a tap asks Telegram for the tick.
vi.mock('../libs/telegram/tapFeedback', () => ({ tapFeedback: vi.fn() }));

const readFields = (region: HTMLElement) => {
  const terms = within(region)
    .getAllByRole('term')
    .map((term) => term.textContent);
  const values = within(region)
    .getAllByRole('definition')
    .map((value) => value.textContent);
  return terms.map((term, index) => `${term}: ${values[index]}`);
};

const buildStorage = (progress?: string) =>
  createMemoryStorage({
    [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO),
    ...(progress === undefined ? {} : { [PROGRESS_KEY]: progress }),
  });

// The screen with one collection open, as its address keeps it.
const openAt = (collectionId: string) => `/progress?${SEARCH_PARAMS.openCollection}=${collectionId}`;

describe('progress', () => {
  let server: FakeBundleServer;

  beforeEach(() => {
    vi.clearAllMocks();
    server = installFakeBundleServer();
  });

  it('moves the count of a renamed collection to its new id and stores it', async () => {
    server.manifest = {
      ...server.manifest,
      replacements: [{ kind: 'collectibles', old: 'pink-birds', new: 'flamingos' }],
    };
    const storage = buildStorage(JSON.stringify({ 'pink-birds': 9 }));
    renderAppAt('/progress', CHAPTER_TWO, storage);
    const hundred = await screen.findByRole('list', { name: 'По коллекциям' });
    await waitFor(() => expect(hundred).toHaveTextContent('Фламинго 9 из 100'));
    await waitFor(async () =>
      expect(JSON.parse((await storage.getItem(PROGRESS_KEY)) ?? '{}')).toEqual({ flamingos: 9 }),
    );
  });

  it('shows what counts for 100% and every category with its sets, menu path and reward', async () => {
    const { router, user } = renderAppAt('/progress', CHAPTER_TWO, buildStorage(JSON.stringify({ flamingos: 7 })));
    const hundred = await screen.findByRole('list', { name: 'По коллекциям' });
    expect(
      within(hundred)
        .getAllByRole('listitem')
        .map((row) => row.textContent),
    ).toEqual(['Карты Наборы: 0 из 2', 'Фламинго 7 из 100+1 к счётчику "Фламинго"']);
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument();
    // Cards 0 of 2 sets and flamingos 7 of 100 weigh the same, so the total is 3.5, rounded down.
    const total = screen.getByRole('region', { name: 'Коллекции для 100%' });
    expect(total).toHaveTextContent('Собрано3%');
    expect(total).toHaveTextContent('Здесь только коллекции со счётчиком.');
    const cards = screen.getByRole('region', { name: 'Карты' });
    await user.click(within(cards).getByRole('button', { name: /^Карты/ }));
    expect(router.state.location.search).toBe('?open=cards');
    expect(within(cards).getByRole('list', { name: 'Пометки' })).toHaveTextContent('Можно упустить');
    expect(readFields(cards)).toEqual([
      'Собрано: 0 из 48',
      'Полных наборов: 0 из 3',
      'Нужно для 100%: 2 набора',
      'Где в меню: Progress > Collections > Карты',
      'Награда: Трофей',
    ]);
    expect(within(cards).getByRole('spinbutton', { name: 'Красный набор' })).toHaveValue(0);
    const flamingos = screen.getByRole('region', { name: 'Фламинго' });
    // One is open at a time, so the list stays short.
    await user.click(within(flamingos).getByRole('button', { name: /^Фламинго/ }));
    expect(within(cards).queryByRole('spinbutton')).not.toBeInTheDocument();
    expect(within(flamingos).queryByRole('list', { name: 'Пометки' })).not.toBeInTheDocument();
    expect(within(flamingos).getByRole('spinbutton', { name: 'Собрано' })).toHaveValue(7);
    expect(readFields(flamingos)).toEqual([
      'Собрано: 7 из 125',
      'Нужно для 100%: 100',
      'Где в меню: Progress > Collections > Фламинго',
    ]);
  });

  it('leads from a collection to its points on the map, and only when it has any', async () => {
    const { router, user } = renderAppAt(openAt('flamingos'), CHAPTER_TWO);
    expect(await screen.findByRole('spinbutton', { name: 'Собрано' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^Точки на карте/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Карты/ }));
    // One point is no route.
    expect(screen.queryByRole('link', { name: 'Маршрут по точкам' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Точки на карте 1 точка' }));
    expect(router.state.location.pathname).toBe('/map');
    expect(router.state.location.search).toBe('?collection=cards');
  });

  it('leads through the points of a collection the map draws several of', async () => {
    const pier = pickById(MAIN_FILE.locations, 'pier-card');
    server.extraLocations = [{ ...pier, id: 'far-card', y: 2840 }];
    renderAppAt(openAt('cards'), CHAPTER_TWO);
    expect(await screen.findByRole('link', { name: 'Маршрут по точкам' })).toHaveAttribute(
      'href',
      '/map?collection=cards&route=1',
    );
  });

  it('stops the 100% row at the target and keeps a later collection without its name', async () => {
    renderAppAt('/progress', CHAPTER_TWO, buildStorage(JSON.stringify({ flamingos: 120 })));
    const hundred = await screen.findByRole('list', { name: 'По коллекциям' });
    expect(hundred).toHaveTextContent('Фламинго 100 из 100');
    expect(screen.getByText('Ещё одна коллекция откроется с главы 3.')).toBeInTheDocument();
    expect(screen.queryByText('Фрески третьей главы')).not.toBeInTheDocument();
  });

  it('keeps the marks of a set the chapter closes in the count, and the set in place without its name', async () => {
    renderAppAt(openAt('cards'), CHAPTER_TWO, buildStorage(JSON.stringify({ 'cards-gold': 2 })));
    const cards = await screen.findByRole('region', { name: 'Карты' });
    expect(readFields(cards)[0]).toBe('Собрано: 2 из 48');
    expect(within(cards).getByText('Ещё один набор откроется с главы 3.')).toBeInTheDocument();
    expect(within(cards).queryByText('Золотой набор')).not.toBeInTheDocument();
  });

  it('saves a mark and counts a set as full once every item of it is marked', async () => {
    const storage = buildStorage();
    const { user } = renderAppAt(openAt('cards'), CHAPTER_TWO, storage);
    const cards = await screen.findByRole('region', { name: 'Карты' });
    await user.click(within(cards).getByRole('button', { name: '+1 к счётчику "Красный набор"' }));
    expect(readFields(cards)[0]).toBe('Собрано: 1 из 48');
    const total = screen.getByRole('region', { name: 'Коллекции для 100%' });
    expect(total).toHaveTextContent('Собрано0%');
    expect(tapFeedback).toHaveBeenCalledTimes(1);
    const blue = within(cards).getByRole('spinbutton', { name: 'Синий набор' });
    await user.clear(blue);
    await user.type(blue, '24{Enter}');
    expect(readFields(cards).slice(0, 2)).toEqual(['Собрано: 25 из 48', 'Полных наборов: 1 из 3']);
    expect(screen.getByRole('list', { name: 'По коллекциям' })).toHaveTextContent('Наборы: 1 из 2');
    expect(total).toHaveTextContent('Собрано25%');
    await waitFor(() =>
      expect(JSON.parse(storage.values.get(PROGRESS_KEY) ?? '{}')).toEqual({ 'cards-red': 1, 'cards-blue': 24 }),
    );
  });

  it('raises a collection without sets from its closed line, up to its size', async () => {
    const storage = buildStorage(JSON.stringify({ flamingos: 124 }));
    const { user } = renderAppAt('/progress', CHAPTER_TWO, storage);
    const addOne = await screen.findByRole('button', { name: '+1 к счётчику "Фламинго"' });
    await user.click(addOne);
    await waitFor(() => expect(storage.values.get(PROGRESS_KEY)).toBe('{"flamingos":125}'));
    expect(tapFeedback).toHaveBeenCalledTimes(1);
    expect(addOne).toBeDisabled();
  });

  it('offers no undo of an older count once a newer one is typed', async () => {
    const storage = buildStorage(JSON.stringify({ flamingos: 5 }));
    const { user } = renderAppAt('/progress', CHAPTER_TWO, storage);
    await user.click(await screen.findByRole('button', { name: '+1 к счётчику "Фламинго"' }));
    expect(screen.getByRole('button', { name: 'Отменить' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Фламинго/ }));
    const field = screen.getByRole('spinbutton');
    await user.clear(field);
    await user.type(field, '50{Enter}');
    await waitFor(() => expect(storage.values.get(PROGRESS_KEY)).toBe('{"flamingos":50}'));
    expect(screen.queryByRole('button', { name: 'Отменить' })).not.toBeInTheDocument();
  });

  it('does not take a count above the size of the set', async () => {
    const { user } = renderAppAt(openAt('cards'), CHAPTER_TWO, buildStorage(JSON.stringify({ 'cards-red': 24 })));
    const cards = await screen.findByRole('region', { name: 'Карты' });
    expect(within(cards).getByRole('button', { name: '+1 к счётчику "Красный набор"' })).toBeDisabled();
    const red = within(cards).getByRole('spinbutton', { name: 'Красный набор' });
    await user.type(red, '9');
    await user.tab();
    expect(red).toHaveAttribute('aria-invalid', 'true');
    expect(red).toHaveAccessibleDescription('Число от 0 до 24.');
    expect(within(cards).getByRole('alert')).toHaveTextContent('Число от 0 до 24.');
    expect(readFields(cards)[0]).toBe('Собрано: 24 из 48');
  });

  it('shows a failed read with a retry instead of an empty list that a save would overwrite', async () => {
    const stored = buildStorage(JSON.stringify({ flamingos: 7 }));
    let readFails = true;
    const storage = {
      ...stored,
      getItem: (key: string) =>
        key === PROGRESS_KEY && readFails ? Promise.reject(new Error('offline')) : stored.getItem(key),
    };
    const { user } = renderAppAt('/progress', CHAPTER_TWO, storage);
    const retry = await screen.findByRole('button', { name: 'Повторить' });
    expect(
      screen.getByText('Не удалось прочитать ваши отметки. Они не потеряны, попробуйте ещё раз.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Карты' })).not.toBeInTheDocument();
    readFails = false;
    await user.click(retry);
    const hundred = await screen.findByRole('list', { name: 'По коллекциям' });
    expect(hundred).toHaveTextContent('Фламинго 7 из 100');
  });

  it('keeps a mark that could not be saved on screen and saves it on retry', async () => {
    const stored = buildStorage();
    let writeFails = true;
    const storage = {
      ...stored,
      setItem: (key: string, value: string) =>
        key === PROGRESS_KEY && writeFails ? Promise.reject(new Error('offline')) : stored.setItem(key, value),
    };
    const { user } = renderAppAt(openAt('cards'), CHAPTER_TWO, storage);
    const cards = await screen.findByRole('region', { name: 'Карты' });
    await user.click(within(cards).getByRole('button', { name: '+1 к счётчику "Синий набор"' }));
    expect(await screen.findByText('Отметка не сохранилась, попробуйте ещё раз.')).toBeInTheDocument();
    expect(readFields(cards)[0]).toBe('Собрано: 1 из 48');
    writeFails = false;
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    await waitFor(() => expect(stored.values.get(PROGRESS_KEY)).toBe('{"cards-blue":1}'));
    expect(screen.queryByText('Отметка не сохранилась, попробуйте ещё раз.')).not.toBeInTheDocument();
  });

  it('says a mark was dropped for the marks of another device and stops saying it once a mark is saved', async () => {
    const stored = buildStorage();
    let otherDeviceWrote = false;
    const storage = {
      ...stored,
      // As the device copy does: the other device wrote 5 red cards first, so the first save here is refused.
      setItem: async (key: string, value: string) => {
        if (key === PROGRESS_KEY && !otherDeviceWrote) {
          otherDeviceWrote = true;
          stored.values.set(key, '{"cards-red":5}');
          throw new StaleCopyError(key);
        }
        return stored.setItem(key, value);
      },
    };
    const { user } = renderAppAt(openAt('cards'), CHAPTER_TWO, storage);
    const notice = 'Отметки изменились на другом устройстве, последнее действие не сохранено.';
    const cards = await screen.findByRole('region', { name: 'Карты' });
    const blue = within(cards).getByRole('button', { name: '+1 к счётчику "Синий набор"' });
    await user.click(blue);
    expect(await screen.findByRole('alert')).toHaveTextContent(notice);
    await waitFor(() => expect(readFields(cards)[0]).toBe('Собрано: 5 из 48'));
    // The fresh marks replace the old ones in place, so the pressed button keeps its focus.
    expect(blue).toHaveFocus();
    await user.click(blue);
    await waitFor(() => expect(stored.values.get(PROGRESS_KEY)).toBe('{"cards-red":5,"cards-blue":1}'));
    expect(screen.queryByText(notice)).not.toBeInTheDocument();
  });

  it('offers no undo of a mark dropped for the marks of another device', async () => {
    const stored = buildStorage(JSON.stringify({ flamingos: 7 }));
    const storage = {
      ...stored,
      setItem: async (key: string) => {
        stored.values.set(key, '{"flamingos":20}');
        throw new StaleCopyError(key);
      },
    };
    const { user } = renderAppAt('/progress', CHAPTER_TWO, storage);
    await user.click(await screen.findByRole('button', { name: '+1 к счётчику "Фламинго"' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Отметки изменились на другом устройстве');
    await waitFor(() => expect(screen.getByRole('button', { name: /^Фламинго/ })).toHaveTextContent('20 из 100'));
    expect(screen.queryByRole('button', { name: 'Отменить' })).not.toBeInTheDocument();
  });

  it('hides the note about marks of another device once the player dismisses it', async () => {
    const stored = buildStorage();
    const storage = {
      ...stored,
      setItem: async (key: string) => {
        throw new StaleCopyError(key);
      },
    };
    const { user } = renderAppAt(openAt('cards'), CHAPTER_TWO, storage);
    await user.click(await screen.findByRole('button', { name: '+1 к счётчику "Синий набор"' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Отметки изменились на другом устройстве');
    await user.click(screen.getByRole('button', { name: 'Понятно' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('stores the newest marks when the storage answers an earlier write last', async () => {
    const stored = buildStorage();
    // Writes wait here until the test answers them, newest first, as requests that overtake each other.
    const pending: (() => void)[] = [];
    const storage = {
      ...stored,
      setItem: (key: string, value: string) =>
        new Promise<void>((resolve) => pending.push(() => void stored.setItem(key, value).then(resolve))),
    };
    const { user } = renderAppAt(openAt('cards'), CHAPTER_TWO, storage);
    const cards = await screen.findByRole('region', { name: 'Карты' });
    const addRed = within(cards).getByRole('button', { name: '+1 к счётчику "Красный набор"' });
    await user.click(addRed);
    await user.click(addRed);
    while (pending.length > 0) {
      await act(async () => pending.pop()?.());
    }
    expect(stored.values.get(PROGRESS_KEY)).toBe('{"cards-red":2}');
  });
});
