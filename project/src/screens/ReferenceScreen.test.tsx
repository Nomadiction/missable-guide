import { act, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { installFakeBundleServer, type FakeBundleServer } from '../test/fakeBundleServer';
import { buildGuide, MAIN_FILE_RU } from '../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../test/fixtures/settingsFixture';
import { renderAppAt } from '../test/renderAppAt';

describe('guide start', () => {
  let server: FakeBundleServer;

  beforeEach(() => {
    server = installFakeBundleServer();
  });

  it('lists the groups that have topics, in the bundle order, with their counts', async () => {
    renderAppAt('/reference');
    const list = await screen.findByRole('list', { name: 'Темы' });
    expect(list.textContent).toBe('Сюжет и главы 3 темыДеньги 3 темыУправление и настройки 1 тема');
    expect(document.documentElement.lang).toBe('ru');
    expect(screen.getByRole('main')).toContainElement(list);
  });

  it('leads a group with the guides of its topics, but not with those of a chapter', async () => {
    server.guides = [
      buildGuide(),
      buildGuide({ id: 'sell-loot', topic: 'money-ch2', title: 'Сдайте добычу' }),
      buildGuide({ id: 'late', topic: 'money-ch2', title: 'Поздняя карточка', chapter_min: 3 }),
    ];
    const { router } = renderAppAt('/group/money', CHAPTER_TWO);
    const guides = within(await screen.findByRole('list', { name: 'По шагам' })).getAllByRole('heading');
    expect(guides.map((guide) => guide.textContent)).toEqual(['Сдайте добычу']);
    await act(() => router.navigate('/group/story'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Сюжет и главы' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'По шагам' })).not.toBeInTheDocument();
  });

  it('names a failed load and loads again on retry', async () => {
    server.failing.add(MAIN_FILE_RU);
    const { user } = renderAppAt('/reference');
    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось загрузить справочник.');

    server.failing.clear();
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByRole('link', { name: /Деньги/ })).toBeInTheDocument();
  });

  it('follows a new bundle when the main file is gone after a deploy', async () => {
    server.missing.add(MAIN_FILE_RU);
    const { user } = renderAppAt('/reference');
    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось загрузить справочник.');

    const deployed = 'data.ru.000000000009.json';
    server.manifest = { ...server.manifest, files: { ...server.manifest.files, ru: deployed } };
    server.renamed.set(deployed, MAIN_FILE_RU);
    const oldReads = server.requests.filter((name) => name === MAIN_FILE_RU).length;
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByRole('link', { name: /Деньги/ })).toBeInTheDocument();
    expect(server.requests.filter((name) => name === MAIN_FILE_RU).length).toBe(oldReads);
  });

  it('opens a group and lists its topics with fact counts', async () => {
    const { user } = renderAppAt('/reference');
    await user.click(await screen.findByRole('link', { name: /Деньги/ }));
    const heading = await screen.findByRole('heading', { level: 1, name: 'Деньги' });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(screen.getByRole('link', { name: 'Деньги во второй главе 4 факта' })).toBeInTheDocument();
    expect(screen.getByText('Сюжетная тема, откроется с главы 3.')).toBeInTheDocument();
    expect(screen.queryByText(/Деньги третьей главы/)).not.toBeInTheDocument();
  });

  it('lists an ending topic under a neutral name', async () => {
    renderAppAt('/group/story', { language: 'ru', chapter: 'done', spoilerMode: 'all' });
    expect(await screen.findAllByRole('link', { name: 'Тема о финале, закрыта от спойлеров' })).toHaveLength(2);
    expect(screen.queryByText(/Финал|Кто выживет/)).not.toBeInTheDocument();
  });

  it('reads the manifest past the HTTP cache and retries it after a failure', async () => {
    server.failing.add('manifest.json');
    const { user } = renderAppAt('/reference');
    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось загрузить справочник.');
    expect(server.cacheModes.get('manifest.json')).toBe('no-store');

    server.failing.clear();
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByRole('link', { name: /Деньги/ })).toBeInTheDocument();
  });

  it('shows the loading state while a retry is under way', async () => {
    server.failing.add(MAIN_FILE_RU);
    const { user } = renderAppAt('/reference');
    await screen.findByRole('alert');
    let release = () => {};
    server.gate = new Promise((resolve) => {
      release = resolve;
    });
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByLabelText('Загружаем справочник')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Повторить' })).not.toBeInTheDocument();
    server.failing.clear();
    release();
    expect(await screen.findByRole('link', { name: /Деньги/ })).toBeInTheDocument();
  });

  it('leads the world group to the map filtered to safehouses or garages', async () => {
    const { router, user } = renderAppAt('/group/world', { language: 'ru', chapter: 1, spoilerMode: 'my-chapter' });
    expect(await screen.findByRole('link', { name: 'Гаражи на карте' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Убежища на карте' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Карта' })).toBeInTheDocument();
    expect(router.state.location.search).toBe('?layer=safehouse');
  });
});
