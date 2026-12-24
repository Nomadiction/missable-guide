import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { LOCATIONS_KEY, MISSIONS_KEY } from '../libs/progress/constants/progressKey';
import { SETTINGS_KEY } from '../libs/settings/constants/settingsKey';
import { installFakeBundleServer, type FakeBundleServer } from '../test/fakeBundleServer';
import { CHAPTER_TWO } from '../test/fixtures/settingsFixture';
import { createMemoryStorage } from '../test/memoryStorage';
import { renderAppAt } from '../test/renderAppAt';

describe('search', () => {
  let server: FakeBundleServer;
  beforeEach(() => {
    server = installFakeBundleServer();
  });

  it('moves the mark of a renamed mission before it says the mission is done', async () => {
    server.manifest = { ...server.manifest, replacements: [{ kind: 'missions', old: 'kirk-job', new: 'side-job' }] };
    const storage = createMemoryStorage({
      [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO),
      [MISSIONS_KEY]: JSON.stringify(['kirk-job']),
    });
    renderAppAt('/search?q=кирк', CHAPTER_TWO, storage);
    const missions = await screen.findByRole('list', { name: 'Миссии' });
    await waitFor(() => expect(within(missions).getByRole('link', { name: /Пройдена/ })).toBeInTheDocument());
    await waitFor(() => expect(storage.values.get(MISSIONS_KEY)).toBe('["side-job"]'));
  });

  it('finds topics and facts as the player types and keeps the query in the address', async () => {
    const { router, user } = renderAppAt('/search');
    expect(await screen.findByText('Введите хотя бы две буквы.')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Что найти'), 'деньг');
    expect(router.state.location.search).toBe('?q=%D0%B4%D0%B5%D0%BD%D1%8C%D0%B3');
    expect(await screen.findByRole('link', { name: /Деньги во второй главе/ })).toBeInTheDocument();
    // The count is read out, and a topic of a later chapter is neither counted nor shown.
    expect(screen.getByText(/^Нашлось: \d+ результат/)).toHaveAttribute('role', 'status');
    expect(screen.queryByText(/Деньги третьей главы/)).not.toBeInTheDocument();
  });

  it('offers topics to start from until something is typed', async () => {
    const { user } = renderAppAt('/search');
    const starters = await screen.findByRole('list', { name: 'С чего начать' });
    expect(within(starters).getByRole('link', { name: /Розыск/ })).toHaveAttribute('href', '/topic/wanted-police');
    await user.type(screen.getByLabelText('Что найти'), 'деньг');
    await waitFor(() => expect(screen.queryByRole('list', { name: 'С чего начать' })).not.toBeInTheDocument());
  });

  it('offers no starter topic that spoilers keep closed', async () => {
    renderAppAt('/search', { ...CHAPTER_TWO, chapter: 0 });
    const starters = await screen.findByRole('list', { name: 'С чего начать' });
    expect(starters).toHaveTextContent(/Розыск/);
    expect(within(starters).getAllByRole('listitem')).toHaveLength(1);
  });

  it('leads a found section to its topic narrowed to that section', async () => {
    renderAppAt('/search?q=как ввести');
    const sections = await screen.findByRole('list', { name: 'Разделы тем' });
    expect(within(sections).getByRole('link', { name: 'Как ввести Кнопки и коды' })).toHaveAttribute(
      'href',
      '/topic/pad-and-codes?section=enter',
    );
  });

  it('keeps the sections of a closed topic out of the results', async () => {
    renderAppAt('/search?q=выплата');
    expect(await screen.findByText('По запросу "выплата" ничего нет.')).toBeInTheDocument();
  });

  it('says plainly when nothing matches and never shows what spoilers hide', async () => {
    renderAppAt('/search?q=поворот');
    expect(await screen.findByText('По запросу "поворот" ничего нет.')).toHaveAttribute('role', 'status');
  });

  it('finds a fact that names a hidden trophy and keeps it closed until it is tapped', async () => {
    server.hiddenTrophyFacts = new Set(['safe-buy']);
    const { user } = renderAppAt('/search?q=квартиру');
    await user.click(await screen.findByRole('button', { name: 'Показать спойлер 1' }));
    expect(screen.getByText('Квартиру лучше купить до третьей главы.')).toBeInTheDocument();
  });

  it('says that a guessed match is not exact', async () => {
    renderAppAt('/search?q=квортира');
    expect(await screen.findByText(/^Точного совпадения нет\. Похожее: \d+ результат/)).toHaveAttribute(
      'role',
      'status',
    );
  });

  it('groups found missions under their own heading, each row leading to the mission', async () => {
    renderAppAt('/search?q=кирк');
    const missions = await screen.findByRole('list', { name: 'Миссии' });
    expect(within(missions).getByRole('link', { name: /Подработка у Кирка/ })).toHaveAttribute(
      'href',
      '/mission/side-job',
    );
    expect(screen.queryByText(/Последний бой/)).not.toBeInTheDocument();
  });

  it('leads a found collection to the progress screen', async () => {
    renderAppAt('/search?q=фламинго');
    const collections = await screen.findByRole('list', { name: 'Коллекции' });
    expect(within(collections).getByRole('link', { name: 'Фламинго' })).toHaveAttribute(
      'href',
      '/progress?open=flamingos',
    );
  });

  it('lists found places under their own heading', async () => {
    renderAppAt('/search?q=harbor');
    const places = await screen.findByRole('list', { name: 'Места' });
    expect(within(places).getByRole('link', { name: /Harbor/ })).toBeInTheDocument();
  });

  it('shows a found point as its card', async () => {
    renderAppAt('/search?q=дока');
    const points = await screen.findByRole('list', { name: 'Точки' });
    expect(within(points).getByText('Машина у дока')).toBeInTheDocument();
  });

  it('lists found vehicles, each leading to its screen', async () => {
    renderAppAt('/search?q=runner');
    const vehicles = await screen.findByRole('list', { name: 'Машины' });
    expect(within(vehicles).getByRole('link', { name: /Declasse Runner/ })).toHaveAttribute(
      'href',
      '/vehicle/dock-runner',
    );
  });

  it('lists found tips under their own heading', async () => {
    renderAppAt('/search?q=совет номер');
    const tips = await screen.findByRole('list', { name: 'Советы' });
    expect(within(tips).getAllByRole('listitem')).toHaveLength(7);
  });

  it('shows a matching fact as the same card as everywhere else', async () => {
    renderAppAt('/search?q=квартир');
    expect(await screen.findByRole('article')).toHaveTextContent('Квартиру лучше купить до третьей главы.');
  });

  it('says why a found mission shows no done mark when the marks could not be read', async () => {
    const stored = createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO) });
    const storage = {
      ...stored,
      getItem: (key: string) => (key === MISSIONS_KEY ? Promise.reject(new Error('offline')) : stored.getItem(key)),
    };
    renderAppAt('/search?q=кирка', CHAPTER_TWO, storage);
    expect(await screen.findByText(/Не удалось прочитать ваши отметки/)).toBeInTheDocument();
  });

  it('says why its points have no ticks when the marks could not be read', async () => {
    const stored = createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO) });
    const storage = {
      ...stored,
      getItem: (key: string) => (key === LOCATIONS_KEY ? Promise.reject(new Error('offline')) : stored.getItem(key)),
    };
    renderAppAt('/search?q=дока', CHAPTER_TWO, storage);
    expect(await screen.findByText(/Не удалось прочитать ваши отметки/)).toBeInTheDocument();
  });
});
