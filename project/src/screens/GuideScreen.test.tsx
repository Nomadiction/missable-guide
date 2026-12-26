import { act, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BOOKMARKS_KEY } from '../libs/bookmarks/constants/bookmarksKey';
import { FACTS_KEY, MISSIONS_KEY, STEPS_KEY } from '../libs/progress/constants/progressKey';
import { SETTINGS_KEY } from '../libs/settings/constants/settingsKey';
import type { AppSettings } from '../libs/settings/settingsTypes';
import { successFeedback } from '../libs/telegram/successFeedback';
import { installFakeBundleServer, type FakeBundleServer } from '../test/fakeBundleServer';
import { buildGuide } from '../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../test/fixtures/settingsFixture';
import { createMemoryStorage } from '../test/memoryStorage';
import { readSharedPath } from '../test/readSharedPath';
import { renderAppAt } from '../test/renderAppAt';
import { stubTiles } from '../test/StubLeafletTileMap';

vi.mock('../modules/chapters/constants/chapterArt', () => ({ CHAPTER_ART: { 'chapter-2': '/chapter-2.webp' } }));
vi.mock('../libs/tileMap/LeafletTileMap', () => import('../test/StubLeafletTileMap'));
// jsdom has no haptics, so the tests check that Telegram is asked for them.
vi.mock('../libs/telegram/successFeedback', () => ({ successFeedback: vi.fn() }));

const PATH = '/guide/grab-shotgun';

function openGuide(stored: Record<string, string> = {}, path = PATH, settings: AppSettings = CHAPTER_TWO) {
  const storage = createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(settings), ...stored });
  return { ...renderAppAt(path, settings, storage), storage };
}

const findSteps = async () => within(await screen.findByRole('list', { name: 'Что делать' })).findAllByRole('button');
const readPressed = (buttons: HTMLElement[]) => buttons.map((button) => button.getAttribute('aria-pressed'));

describe('guide', () => {
  let server: FakeBundleServer;

  beforeEach(() => {
    vi.clearAllMocks();
    server = installFakeBundleServer();
    server.guides = [buildGuide()];
    stubTiles.load = false;
  });

  it('tells what to do by steps, where, by when, and rests on facts that open below', async () => {
    const { user } = openGuide();
    expect(await screen.findByRole('heading', { level: 1, name: 'Заберите дробовик' })).toBeInTheDocument();
    expect((await findSteps()).map((step) => step.textContent)).toEqual([
      // The step to do now says how to tick it.
      '1Поднимитесь в номер.Сделали? Нажмите, чтобы отметить.',
      '2Откройте шкаф.',
      '3Заберите дробовик.',
    ]);
    expect(within(screen.getByRole('region', { name: 'Где' })).getByText('Номер у пирса.')).toBeInTheDocument();
    const when = within(screen.getByRole('region', { name: 'Когда' }));
    expect(when.getByRole('link', { name: 'Миссия Конец второй главы' })).toHaveAttribute('href', '/mission/finale-2');
    // The sources say nothing of a miss, so there is no empty block about it.
    expect(screen.queryByRole('region', { name: 'Если пропустить' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'На чём основано: 1 факт' }));
    expect(screen.getByText('Дробовик в номере надо забрать до конца главы.')).toBeInTheDocument();
  });

  it('says which mission a guide is done in when it exists only there', async () => {
    server.guides = [buildGuide({ when: { text: 'В последней миссии.', facts: ['ch2-gone'], during: 'finale-2' } })];
    openGuide();
    expect(await screen.findByText('Во время Конец второй главы')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Миссия Конец второй главы' })).toHaveAttribute(
      'href',
      '/mission/finale-2',
    );
  });

  it('stores each ticked step under its lasting number, and the last one marks the fact done', async () => {
    const { storage, user } = openGuide();
    const [first, second, third] = await findSteps();
    expect(first).toHaveAttribute('aria-current', 'step');
    await user.click(second as HTMLElement);
    // The second step on screen has number 3, the third bit.
    await waitFor(() => expect(storage.values.get(STEPS_KEY)).toBe('{"grab-shotgun":4}'));
    expect(screen.getByText('1 из 3 шагов')).toBeInTheDocument();
    await user.click(first as HTMLElement);
    expect(first).not.toHaveAttribute('aria-current');
    expect(third).toHaveAttribute('aria-current', 'step');
    expect(screen.queryByRole('link', { name: 'Что делать дальше' })).not.toBeInTheDocument();
    await user.click(third as HTMLElement);
    await waitFor(() => expect(storage.values.get(FACTS_KEY)).toBe('["ch2-gone"]'));
    // A finished guide is told by its mark, and the steps before the last tick wait in case it is taken back.
    expect(storage.values.get(STEPS_KEY)).toBe('{"grab-shotgun":5}');
    expect(screen.getByRole('button', { name: 'Сделано, снять отметку' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Что делать дальше' })).toHaveAttribute('href', '/');
  });

  it('opens a finished guide again when a step is taken back, and keeps the other steps', async () => {
    const { storage, user } = openGuide({ [FACTS_KEY]: '["ch2-gone"]' });
    const steps = await findSteps();
    expect(readPressed(steps)).toEqual(['true', 'true', 'true']);
    await user.click(steps[2] as HTMLElement);
    await waitFor(() => expect(storage.values.get(FACTS_KEY)).toBe('[]'));
    await waitFor(() => expect(storage.values.get(STEPS_KEY)).toBe('{"grab-shotgun":5}'));
    expect(readPressed(steps)).toEqual(['true', 'true', 'false']);
  });

  it('marks everything at once, and taking that back returns the steps ticked before', async () => {
    const { storage, user } = openGuide({ [STEPS_KEY]: '{"grab-shotgun":1}' });
    await user.click(await screen.findByRole('button', { name: 'Отметить сделанным' }));
    expect(readPressed(await findSteps())).toEqual(['true', 'true', 'true']);
    await waitFor(() => expect(storage.values.get(FACTS_KEY)).toBe('["ch2-gone"]'));
    await user.click(screen.getByRole('button', { name: 'Сделано, снять отметку' }));
    expect(readPressed(await findSteps())).toEqual(['true', 'false', 'false']);
    await waitFor(() => expect(storage.values.get(FACTS_KEY)).toBe('[]'));
  });

  it('takes the mark back from the toast with the steps ticked before it', async () => {
    const { storage, user } = openGuide({ [STEPS_KEY]: '{"grab-shotgun":1}' });
    await user.click(await screen.findByRole('button', { name: 'Отметить сделанным' }));
    await waitFor(() => expect(storage.values.get(FACTS_KEY)).toBe('["ch2-gone"]'));
    expect(successFeedback).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Отменить' }));
    await waitFor(() => expect(storage.values.get(FACTS_KEY)).toBe('[]'));
    expect(readPressed(await findSteps())).toEqual(['true', 'false', 'false']);
  });

  it('shares a link that opens the same guide', async () => {
    openGuide();
    await findSteps();
    expect(readSharedPath()).toBe(PATH);
  });

  it('marks the mission of a guide about a mission', async () => {
    server.guides = [buildGuide({ mark: { kind: 'mission', id: 'side-job' }, covers: { facts: [], missions: [] } })];
    const { storage, user } = openGuide();
    await user.click(await screen.findByRole('button', { name: 'Отметить сделанным' }));
    await waitFor(() => expect(storage.values.get(MISSIONS_KEY)).toBe('["side-job"]'));
  });

  it('says what helps and what a miss costs, and that the sources disagree', async () => {
    const text = (words: string) => ({ text: words, facts: ['ch2-gone'] });
    server.guides = [buildGuide({ tip: text('Ищите у окна.'), if_missed: text('Больше не взять.'), disputed: true })];
    openGuide();
    expect(await screen.findByRole('region', { name: 'Если пропустить' })).toHaveTextContent('Больше не взять.');
    expect(screen.getByRole('region', { name: 'Совет' })).toHaveTextContent('Ищите у окна.');
    expect(screen.getByRole('list', { name: 'Пометки' })).toHaveTextContent('До Конец второй главыДробовикСпорный');
  });

  it('finishes by its steps though a step it no longer has was ticked', async () => {
    const { storage, user } = openGuide({ [STEPS_KEY]: '{"grab-shotgun":8}' });
    for (const step of await findSteps()) {
      await user.click(step);
    }
    await waitFor(() => expect(storage.values.get(FACTS_KEY)).toBe('["ch2-gone"]'));
  });

  it.each([PATH, '/topic/chapter-2-plan'])('moves the steps of a renamed guide on %s', async (path) => {
    server.manifest = { ...server.manifest, replacements: [{ kind: 'guides', old: 'old-id', new: 'grab-shotgun' }] };
    const { storage } = openGuide({ [STEPS_KEY]: '{"old-id":1}' }, path);
    expect(await screen.findByText('1 из 3 шагов')).toBeInTheDocument();
    await waitFor(() => expect(storage.values.get(STEPS_KEY)).toBe('{"grab-shotgun":1}'));
  });

  it('says that a step was not saved and saves it on retry', async () => {
    const storage = createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO) });
    let isOffline = true;
    const flaky = {
      ...storage,
      setItem: (key: string, value: string) =>
        key === STEPS_KEY && isOffline ? Promise.reject(new Error('offline')) : storage.setItem(key, value),
    };
    const { user } = renderAppAt(PATH, CHAPTER_TWO, flaky);
    await user.click((await findSteps())[0] as HTMLElement);
    expect(await screen.findByText('Отметка не сохранилась, попробуйте ещё раз.')).toBeInTheDocument();
    isOffline = false;
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    await waitFor(() => expect(storage.values.get(STEPS_KEY)).toBe('{"grab-shotgun":1}'));
  });

  it.each([PATH, '/', '/topic/chapter-2-plan', '/group/money', '/bookmarks'])(
    'says on %s why the guides have no ticks when the steps could not be read',
    async (path) => {
      server.guides = [buildGuide(path === '/group/money' ? { topic: 'money-ch2' } : {})];
      const stored = createMemoryStorage({
        [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO),
        [BOOKMARKS_KEY]: JSON.stringify({ facts: ['ch2-gone'], missions: [] }),
      });
      const storage = {
        ...stored,
        getItem: (key: string) => (key === STEPS_KEY ? Promise.reject(new Error('offline')) : stored.getItem(key)),
      };
      renderAppAt(path, CHAPTER_TWO, storage);
      expect(await screen.findByText(/Не удалось прочитать ваши отметки/)).toBeInTheDocument();
    },
  );

  it.each(['/topic/chapter-2-plan', '/bookmarks'])('stays off %s while it is a spoiler', async (path) => {
    server.guides = [buildGuide({ spoiler: 3 })];
    openGuide({ [BOOKMARKS_KEY]: JSON.stringify({ facts: ['ch2-gone'], missions: [] }) }, path);
    expect(await screen.findByText('Дробовик в номере надо забрать до конца главы.')).toBeInTheDocument();
    expect(screen.queryByText('Заберите дробовик')).not.toBeInTheDocument();
  });

  it('tells nothing of an ending guide before the tap', async () => {
    server.guides = [buildGuide({ spoiler: 3 })];
    const { user } = openGuide();
    const reveal = await screen.findByRole('button', { name: /Показать спойлер/ });
    expect(screen.queryByText(/дробовик|До последней миссии/i)).not.toBeInTheDocument();
    await user.click(reveal);
    expect(screen.getByText('Заберите дробовик')).toBeInTheDocument();
  });

  it.each([STEPS_KEY, FACTS_KEY])(
    'leaves the steps to read, with no ticks, when %s could not be read',
    async (failing) => {
      const stored = createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO) });
      const storage = {
        ...stored,
        getItem: (key: string) => (key === failing ? Promise.reject(new Error('offline')) : stored.getItem(key)),
      };
      renderAppAt(PATH, CHAPTER_TWO, storage);
      expect(await screen.findByText(/Не удалось прочитать ваши отметки/)).toBeInTheDocument();
      expect(screen.getByText('Откройте шкаф.')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Отметить сделанным' })).not.toBeInTheDocument();
    },
  );

  it('bookmarks the fact of the guide, and the bookmarks show the guide in its place', async () => {
    const { router, storage, user } = openGuide();
    await user.click(await screen.findByRole('button', { name: 'В закладки' }));
    expect(JSON.parse(storage.values.get(BOOKMARKS_KEY) ?? '{}')).toEqual({ facts: ['ch2-gone'], missions: [] });
    await act(() => router.navigate('/bookmarks'));
    const guides = within(await screen.findByRole('list', { name: 'По шагам' }));
    expect(guides.getByRole('link', { name: 'Заберите дробовик' })).toHaveAttribute('href', PATH);
    expect(screen.queryByRole('region', { name: 'Факты' })).not.toBeInTheDocument();
  });

  it('opens the map with the card of its place', async () => {
    stubTiles.load = true;
    const { router, user } = openGuide();
    await user.click(await screen.findByRole('link', { name: 'Показать на карте' }));
    expect(router.state.location.pathname + router.state.location.search).toBe('/map/old-town?point=pier-card');
    const picked = await screen.findByRole('list', { name: 'Выбранная точка' });
    expect(within(picked).getByText('Карта у пирса')).toBeInTheDocument();
  });

  it('opens the area of a place that has no exact point, and does not promise the point', async () => {
    const where = { text: 'У дока.', facts: ['ch2-gone'], location: 'dock-car' };
    server.guides = [buildGuide({ where })];
    openGuide();
    const link = await screen.findByRole('link', { name: 'Открыть район на карте' });
    expect(link).toHaveAttribute('href', '/map/harbor');
    expect(screen.queryByRole('link', { name: 'Показать на карте' })).not.toBeInTheDocument();
  });

  it('names neither the place nor the last mission while they are spoilers', async () => {
    server.guides = [
      buildGuide({
        where: { text: 'Там же.', facts: ['ch2-gone'], location: 'late-car' },
        when: { text: 'Скоро.', facts: ['ch2-gone'], before: 'last-stand' },
      }),
    ];
    openGuide();
    expect(await screen.findByText('Скоро.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Показать на карте' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Последний бой/)).not.toBeInTheDocument();
  });

  it('keeps a guide of a later chapter closed with its title and frame', async () => {
    openGuide({}, PATH, { ...CHAPTER_TWO, chapter: 1 });
    expect(await screen.findByRole('heading', { level: 1, name: 'Дело из сюжета' })).toBeInTheDocument();
    expect(screen.queryByText('Заберите дробовик')).not.toBeInTheDocument();
    expect(document.querySelector('img')).toBeNull();
  });

  it('is offered by the fact it covers, its topic, its mission and the search', async () => {
    server.guides = [buildGuide({ covers: { facts: ['ch2-gone'], missions: ['side-job'] } })];
    const { router } = openGuide({}, '/topic/chapter-2-plan');
    const card = (await screen.findByText('Дробовик в номере надо забрать до конца главы.')).closest('article');
    expect(within(card as HTMLElement).getByRole('link', { name: 'Как это сделать' })).toHaveAttribute('href', PATH);
    expect(screen.getByRole('list', { name: 'По шагам' })).toHaveTextContent('Заберите дробовик');
    await act(() => router.navigate('/mission/side-job'));
    expect(await screen.findByRole('link', { name: /Как это сделать 3 шага/ })).toHaveAttribute('href', PATH);
    // A word of a step alone finds it.
    await act(() => router.navigate('/search?q=шкаф'));
    expect(await screen.findByRole('link', { name: 'Заберите дробовик' })).toHaveAttribute('href', PATH);
  });

  it('offers a way on from a guide that does not exist', async () => {
    openGuide({}, '/guide/nothing-here');
    expect(await screen.findByRole('heading', { level: 1, name: 'Такой страницы нет' })).toBeInTheDocument();
  });
});
