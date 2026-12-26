import { act, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FACTS_KEY, MISSIONS_KEY } from '../libs/progress/constants/progressKey';
import { SETTINGS_KEY } from '../libs/settings/constants/settingsKey';
import { installFakeBundleServer, type FakeBundleServer } from '../test/fakeBundleServer';
import { buildGuide } from '../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../test/fixtures/settingsFixture';
import { createMemoryStorage } from '../test/memoryStorage';
import { renderAppAt } from '../test/renderAppAt';

// The test chapters get a frame here instead of the real files, so a chapter without one can be checked too.
vi.mock('../modules/chapters/constants/chapterArt', () => ({
  CHAPTER_ART: { 'chapter-2': '/chapter-2.webp', 'chapter-3': '/chapter-3.webp', 'chapter-4': '/chapter-4.webp' },
}));

const readRows = (name: string) =>
  within(screen.getByRole('list', { name }))
    .getAllByRole('listitem')
    .map((row) => row.textContent);

const buildStorage = (doneMissions: string[]) =>
  createMemoryStorage({
    [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO),
    [MISSIONS_KEY]: JSON.stringify(doneMissions),
  });

describe('chapter home', () => {
  let server: FakeBundleServer;
  beforeEach(() => {
    server = installFakeBundleServer();
  });

  it('says on its row that a mission is done, in place of the warning, and counts the done ones', async () => {
    const { router, user } = renderAppAt('/', CHAPTER_TWO, buildStorage(['side-job']));
    const missions = await screen.findByRole('region', { name: 'Миссии' });
    // The digest names the next ones only, so a done one shows with the whole list.
    expect(within(missions).queryByText('Подработка у Кирка')).not.toBeInTheDocument();
    await user.click(within(missions).getByRole('button', { name: 'Показать все миссии: 6' }));
    expect(router.state.location.search).toBe('?missions=1');
    expect(within(missions).getByRole('link', { name: 'Подработка у Кирка Пройдена' })).toBeInTheDocument();
    expect(screen.getByText('Пройдено 1 из 6')).toBeInTheDocument();
  });

  it('ticks a mission and a fact off the list of what is gone, counts both and stores the marks', async () => {
    const storage = buildStorage([]);
    const { user } = renderAppAt('/', CHAPTER_TWO, storage);
    const gone = await screen.findByRole('region', { name: 'Успеть до конца главы' });
    // Two missions and one fact: the point of no return and the fact closed as an ending have no tick.
    expect(screen.getByText('Осталось 3 из 3').closest('p')).toHaveTextContent('успеть до миссии Конец второй главы');
    await user.click(within(gone).getByRole('button', { name: 'Готово: Звонок' }));
    await user.click(within(gone).getByRole('button', { name: 'Готово' }));
    expect(screen.getByText('Осталось 1 из 3')).toBeInTheDocument();
    expect(within(gone).getByRole('button', { name: 'Готово' })).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(storage.values.get(FACTS_KEY)).toBe('["ch2-gone"]'));
    expect(JSON.parse(storage.values.get(MISSIONS_KEY) ?? '')).toHaveLength(1);
    await user.click(within(gone).getByRole('button', { name: 'Готово' }));
    expect(screen.getByText('Осталось 2 из 3')).toBeInTheDocument();
  });

  it('puts a guide in place of what it covers, counts it once and ticks it from its card', async () => {
    server.guides = [
      // The first one stands above the list as what to do next, so the second is the one under test.
      buildGuide({
        id: 'answer-call',
        title: 'Ответьте на звонок',
        mark: { kind: 'mission', id: 'call-back' },
        covers: { facts: [], missions: ['call-back'] },
      }),
      buildGuide({ covers: { facts: ['ch2-gone'], missions: ['side-job'] } }),
    ];
    const storage = buildStorage([]);
    const { user } = renderAppAt('/', CHAPTER_TWO, storage);
    const gone = await screen.findByRole('region', { name: 'Успеть до конца главы' });
    const card = within(within(gone).getByRole('list', { name: 'По шагам' }));
    expect(card.getByRole('link', { name: 'Заберите дробовик' })).toHaveAttribute('href', '/guide/grab-shotgun');
    expect(card.getByText('До Конец второй главы')).toBeInTheDocument();
    expect(within(gone).queryByText('Дробовик в номере надо забрать до конца главы.')).not.toBeInTheDocument();
    expect(within(gone).queryByText('Подработка у Кирка')).not.toBeInTheDocument();
    expect(screen.getByText('Осталось 2 из 2')).toBeInTheDocument();
    await user.click(card.getByRole('button', { name: 'Готово' }));
    expect(screen.getByText('Осталось 1 из 2')).toBeInTheDocument();
    await waitFor(() => expect(storage.values.get(FACTS_KEY)).toBe('["ch2-gone"]'));
  });

  it('puts the next step first and follows the ticks of the player', async () => {
    server.guides = [buildGuide()];
    const { router, user } = renderAppAt('/', CHAPTER_TWO, buildStorage([]));
    const next = await screen.findByRole('region', { name: 'Что дальше' });
    expect(next).toHaveTextContent('Шаг 1. Поднимитесь в номер.');
    await user.click(within(next).getByRole('link', { name: 'Заберите дробовик' }));
    await user.click(await screen.findByRole('button', { name: /Поднимитесь в номер/ }));
    await act(() => router.navigate('/'));
    const going = await screen.findByRole('region', { name: 'Продолжить' });
    expect(going).toHaveTextContent('Шаг 2. Откройте шкаф.');
    expect(going).toHaveTextContent('1 из 3 шагов');
  });

  it('shows no next step in a chapter the player has left', async () => {
    renderAppAt('/chapter/1', CHAPTER_TWO, buildStorage([]));
    expect(await screen.findByRole('heading', { level: 1, name: 'Глава 1: название' })).toBeInTheDocument();
    expect(await screen.findByRole('region', { name: 'Миссии' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Глава пройдена' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Что дальше' })).not.toBeInTheDocument();
  });

  it('moves the player on to the next chapter once the last mission is done, and offers to save it again after a failure', async () => {
    const stored = buildStorage(['finale-2']);
    let writeFails = true;
    const storage = {
      ...stored,
      setItem: (key: string, value: string) =>
        key === SETTINGS_KEY && writeFails ? Promise.reject(new Error('offline')) : stored.setItem(key, value),
    };
    const { user } = renderAppAt('/', CHAPTER_TWO, storage);
    await user.click(await screen.findByRole('button', { name: 'Перейти к главе 3' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Глава 3: название' })).toBeInTheDocument();
    // The pressed button is gone, so the focus goes to the name of the new chapter.
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
    const failure = await screen.findByRole('alert');
    expect(failure).toHaveTextContent('Не удалось сохранить настройки.');
    writeFails = false;
    await user.click(within(failure).getByRole('button', { name: 'Повторить' }));
    await waitFor(() => expect(failure).not.toBeInTheDocument());
    expect(JSON.parse(stored.values.get(SETTINGS_KEY) ?? '{}')).toMatchObject({ chapter: 3 });
  });

  it('moves the player on to life after the story at the end of the last chapter', async () => {
    const settings = { ...CHAPTER_TWO, chapter: 4, spoilerMode: 'all' } as const;
    const storage = createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(settings) });
    const { user } = renderAppAt('/', settings, storage);
    await user.click(await screen.findByRole('button', { name: /Показать спойлер/ }));
    await user.click(await screen.findByRole('button', { name: 'Отметить сюжет пройденным' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'После сюжета' })).toBeInTheDocument();
    expect(JSON.parse(storage.values.get(SETTINGS_KEY) ?? '{}')).toMatchObject({ chapter: 'done' });
  });

  it('opens from a bundle kept offline since before there were guides', async () => {
    server.guides = undefined;
    renderAppAt('/', CHAPTER_TWO);
    expect(await screen.findByRole('region', { name: 'Успеть до конца главы' })).toBeInTheDocument();
  });

  it('keeps the stubs of what a closed guide covers', async () => {
    server.guides = [buildGuide({ spoiler: 3 })];
    renderAppAt('/', CHAPTER_TWO);
    expect(await screen.findByText('Дробовик в номере надо забрать до конца главы.')).toBeInTheDocument();
    expect(screen.queryByText('Заберите дробовик')).not.toBeInTheDocument();
  });

  it('gives no tick to the facts whose marks could not be read, and keeps the ticks of the missions', async () => {
    const stored = buildStorage([]);
    const storage = {
      ...stored,
      getItem: (key: string) => (key === FACTS_KEY ? Promise.reject(new Error('offline')) : stored.getItem(key)),
    };
    renderAppAt('/', CHAPTER_TWO, storage);
    const gone = await screen.findByRole('region', { name: 'Успеть до конца главы' });
    expect(await screen.findByText(/Не удалось прочитать ваши отметки/)).toBeInTheDocument();
    expect(within(gone).queryByRole('button', { name: 'Готово' })).not.toBeInTheDocument();
    expect(within(gone).getAllByRole('button', { name: /^Готово: / })).not.toHaveLength(0);
  });

  it('gives no tick to a fact opened as a spoiler, as the count leaves it out', async () => {
    const settings = { ...CHAPTER_TWO, spoilerMode: 'all' as const };
    const { user } = renderAppAt('/', settings, createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(settings) }));
    const gone = await screen.findByRole('region', { name: 'Успеть до конца главы' });
    await user.click(within(gone).getByRole('button', { name: /Показать спойлер/ }));
    expect(within(gone).getByText('Кирка не спасти, если не успеть до конца главы.')).toBeInTheDocument();
    expect(within(gone).getAllByRole('button', { name: 'Готово' })).toHaveLength(1);
  });

  it('says a tick of the list was not saved', async () => {
    const stored = buildStorage([]);
    const storage = {
      ...stored,
      setItem: (key: string, value: string) =>
        key === FACTS_KEY ? Promise.reject(new Error('offline')) : stored.setItem(key, value),
    };
    const { user } = renderAppAt('/', CHAPTER_TWO, storage);
    const gone = await screen.findByRole('region', { name: 'Успеть до конца главы' });
    await user.click(await within(gone).findByRole('button', { name: 'Готово' }));
    expect(await screen.findByText('Отметка не сохранилась, попробуйте ещё раз.')).toBeInTheDocument();
  });

  it('offers a retry when the marks could not be read, instead of showing done missions as missable', async () => {
    const stored = buildStorage(['side-job']);
    const storage = {
      ...stored,
      getItem: (key: string) => (key === MISSIONS_KEY ? Promise.reject(new Error('offline')) : stored.getItem(key)),
    };
    renderAppAt('/', CHAPTER_TWO, storage);
    expect(await screen.findByText(/Не удалось прочитать ваши отметки/)).toBeInTheDocument();
  });

  it('moves the mark of a renamed mission to its new id and stores it', async () => {
    server.manifest = { ...server.manifest, replacements: [{ kind: 'missions', old: 'kirk-job', new: 'side-job' }] };
    const storage = buildStorage(['kirk-job']);
    renderAppAt('/', CHAPTER_TWO, storage);
    expect(await screen.findByText('Пройдено 1 из 6')).toBeInTheDocument();
    await waitFor(() => expect(storage.values.get(MISSIONS_KEY)).toBe('["side-job"]'));
  });

  it('opens on the player chapter with what is gone first, then tips, topics and missions', async () => {
    renderAppAt('/?missions=1');
    expect(await screen.findByRole('heading', { level: 1, name: 'Глава 2: название' })).toBeInTheDocument();
    // The first of them is the next thing to do, so the list goes on from the second.
    expect(screen.getByRole('region', { name: 'Что дальше' })).toHaveTextContent('Подработка у Кирка');
    expect(readRows('Успеть до конца главы')).toEqual([
      'Звонок Можно упуститьГотово: Звонок',
      'Конец второй главы Точка невозврата',
    ]);
    const gone = screen.getByRole('region', { name: 'Успеть до конца главы' });
    expect(within(gone).getByText('Дробовик в номере надо забрать до конца главы.')).toBeInTheDocument();
    // Only missable facts of this chapter's topics: neither a plain chapter fact nor a missable fact of another topic.
    expect(within(gone).queryByText('Кирк звонит только во второй главе.')).not.toBeInTheDocument();
    expect(within(gone).queryByText('Машина из миссии пропадает после главы.')).not.toBeInTheDocument();
    // A missable fact that tells an ending stays closed behind its button here too.
    expect(within(gone).queryByText('Кирка не спасти, если не успеть до конца главы.')).not.toBeInTheDocument();
    expect(within(gone).getByRole('button', { name: /Показать спойлер/ })).toBeInTheDocument();
    expect(readRows('Сделать в первую очередь')).toEqual([1, 2, 3, 4, 5].map((n) => `0${n}Совет номер ${n}.`));
    expect(screen.getByRole('link', { name: 'Глава 2: что не пропустить 4 факта' })).toHaveAttribute(
      'href',
      '/topic/chapter-2-plan',
    );
    expect(readRows('Миссии')).toHaveLength(6);
    // The ending mission keeps its place under a neutral name, and no tip of the ending topic shows.
    expect(readRows('Миссии')).toContain('Сюжетная миссия');
    expect(screen.queryByText(/Последний бой|Кирк погибнет/)).not.toBeInTheDocument();
    const missions = screen.getByRole('list', { name: 'Миссии' });
    expect(within(missions).getByRole('link', { name: 'Подработка у Кирка Можно упустить' })).toHaveAttribute(
      'href',
      '/mission/side-job',
    );
  });

  it('heads an opened chapter with its frame, and a chapter without a frame with none', async () => {
    const { user } = renderAppAt('/');
    const heading = await screen.findByRole('heading', { level: 1, name: 'Глава 2: название' });
    expect(heading.closest('.kit-screen-hero')?.querySelector('img')).toHaveAttribute('src', '/chapter-2.webp');
    await user.click(
      within(screen.getByRole('navigation', { name: 'Другие главы' })).getByRole('link', { name: 'Глава 1' }),
    );
    expect(await screen.findByRole('heading', { level: 1, name: 'Глава 1: название' })).toBeInTheDocument();
    expect(document.querySelector('.kit-screen-hero img')).not.toBeInTheDocument();
  });

  it('switches to a neighbouring chapter and keeps a later one closed', async () => {
    const { user } = renderAppAt('/');
    const switcher = await screen.findByRole('navigation', { name: 'Другие главы' });
    expect(within(switcher).getByRole('link', { name: 'Глава 1' })).toHaveAttribute('href', '/chapter/1');
    await user.click(within(switcher).getByRole('link', { name: 'Глава 3' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Глава 3' })).toBeInTheDocument();
    expect(screen.getByText('Сюжетное, откроется с главы 3.')).toBeInTheDocument();
    expect(screen.queryByText(/Поздняя работа|название/)).not.toBeInTheDocument();
  });

  it('opens a closed chapter to a player who says they are in it, and remembers that', async () => {
    const storage = buildStorage([]);
    const { user } = renderAppAt('/chapter/3', CHAPTER_TWO, storage);
    await user.click(await screen.findByRole('button', { name: 'Я уже в главе 3' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Глава 3: название' })).toHaveFocus();
    expect(JSON.parse(storage.values.get(SETTINGS_KEY) ?? '')).toMatchObject({ chapter: 3 });
  });

  it('counts what was missed once the last mission is done, with no word of being in time', async () => {
    renderAppAt('/chapter/2', CHAPTER_TWO, buildStorage(['finale-2']));
    const count = await screen.findByText('Не сделано: 3');
    expect(count.closest('p')).toHaveTextContent(/^Не сделано: 3$/);
    expect(screen.getByRole('region', { name: 'Что можно было успеть в главе' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Успеть до конца главы' })).not.toBeInTheDocument();
  });

  it('links every chapter by its number and names it to a screen reader', async () => {
    renderAppAt('/chapter/3', { language: 'ru', chapter: 2, spoilerMode: 'all' });
    const switcher = await screen.findByRole('navigation', { name: 'Другие главы' });
    expect(
      within(switcher)
        .getAllByRole('link')
        .map((link) => `${link.textContent} ${link.getAttribute('aria-label')}`),
    ).toEqual(['1 Глава 1', '2 Глава 2', '3 Глава 3', '4 Глава 4']);
    expect(within(switcher).getByRole('link', { current: 'page' })).toHaveTextContent('3');
  });

  it('offers a player who has not started the buttons, the settings and the chapters, not a closed chapter', async () => {
    renderAppAt('/', { language: 'ru', chapter: 0, spoilerMode: 'my-chapter' });
    expect(await screen.findByRole('heading', { level: 1, name: 'До начала игры' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Управление' })).toHaveAttribute('href', '/controls');
    expect(screen.getByRole('link', { name: 'Настройки игры' })).toHaveAttribute('href', '/game-settings');
    expect(within(screen.getByRole('list', { name: 'Темы про управление' })).getByRole('link')).toHaveTextContent(
      'Кнопки и коды',
    );
    expect(screen.getByRole('link', { name: /Глава 1/ })).toHaveAttribute('href', '/chapter/1');
    expect(screen.queryByText('Сюжетное, откроется с главы 1.')).not.toBeInTheDocument();
  });

  it('points to life after the story and every chapter once the story is done', async () => {
    renderAppAt('/', { language: 'ru', chapter: 'done', spoilerMode: 'my-chapter' });
    expect(await screen.findByRole('heading', { level: 1, name: 'После сюжета' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Деньги после сюжета 0 фактов' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'План на 100% и платину' })).toHaveAttribute('href', '/plan');
    // The ending chapter is listed by its number only, its title would spoil the end.
    expect(readRows('Главы')).toEqual(['Глава 1: название', 'Глава 2: название', 'Глава 3: название', 'Глава 4']);
  });

  it('opens an ending chapter only by a tap, in every spoiler mode', async () => {
    const { user } = renderAppAt('/chapter/4', { language: 'ru', chapter: 'done', spoilerMode: 'all' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Глава 4' })).toBeInTheDocument();
    expect(screen.queryByText(/Кирк уходит/)).not.toBeInTheDocument();
    expect(document.querySelector('img[src="/chapter-4.webp"]')).toBeNull();
    await user.click(screen.getByRole('button', { name: /Показать спойлер/ }));
    expect(await screen.findByText('Глава 4: Кирк уходит')).toBeInTheDocument();
    // The frame of an ending chapter shows only once the chapter is opened.
    expect(document.querySelector('img[src="/chapter-4.webp"]')).not.toBeNull();
  });

  it('lists every chapter at home when the player chapter is not in this bundle', async () => {
    renderAppAt('/', { language: 'ru', chapter: 7, spoilerMode: 'my-chapter' });
    // The story is not done for this player, so nothing says it is.
    expect(await screen.findByRole('heading', { level: 1, name: 'Главы' })).toBeInTheDocument();
    expect(screen.queryByText('После сюжета')).not.toBeInTheDocument();
    expect(readRows('Главы')).toHaveLength(4);
  });

  it.each(['/chapter/0', '/chapter/9', '/chapter/two', '/chapter/02', '/chapter/1.0'])(
    'offers a way on from %s',
    async (path) => {
      renderAppAt(path);
      expect(await screen.findByRole('heading', { level: 1, name: 'Такой страницы нет' })).toBeInTheDocument();
    },
  );

  it('keeps the guide one tap away in the header', async () => {
    renderAppAt('/');
    const sections = await screen.findByRole('navigation', { name: 'Разделы' });
    expect(within(sections).getByRole('link', { name: 'Темы' })).toHaveAttribute('href', '/reference');
  });
});
