import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { installFakeBundleServer, type FakeBundleServer } from '../test/fakeBundleServer';
import { SOURCES_FILE } from '../test/fixtures/bundleFixture';
import { renderAppAt } from '../test/renderAppAt';

const readFactTexts = () =>
  screen.queryAllByRole('article').map((card) => within(card).getAllByRole('paragraph')[0]?.textContent);

describe('topic', () => {
  let server: FakeBundleServer;

  beforeEach(() => {
    server = installFakeBundleServer();
  });

  it('shows facts up to the chosen chapter and a stub for the rest', async () => {
    renderAppAt('/topic/money-ch2');
    expect(await screen.findByRole('heading', { level: 1, name: 'Деньги во второй главе' })).toBeInTheDocument();
    expect(readFactTexts()).toHaveLength(3);
    // The stub names the spoiler chapter, though the card's badge has a lower one.
    expect(screen.getByText('Сюжетное, откроется с главы 3.')).toBeInTheDocument();
    expect(screen.queryByText('Сюжетный поворот третьей главы.')).not.toBeInTheDocument();
  });

  it('marks the chapter, a missable fact and a disputed one with its other version', async () => {
    renderAppAt('/topic/money-ch2');
    const missable = (await screen.findByText('Машина из миссии пропадает после главы.')).closest('article');
    expect(within(missable as HTMLElement).getByRole('list', { name: 'Пометки факта' }).textContent).toBe(
      'С главы 2Можно упустить',
    );
    const disputed = screen.getByText('Доля в ограблении зависит от команды.').closest('article') as HTMLElement;
    expect(within(disputed).getByText('Спорный')).toBeInTheDocument();
    expect(within(disputed).getByText('Источники расходятся. Другой вариант:')).toBeInTheDocument();
    expect(within(disputed).getByText('Доля фиксированная.')).toBeInTheDocument();
  });

  it('counts the sources of every version on the sources button of a disputed fact', async () => {
    renderAppAt('/topic/money-ch2');
    const plain = (await screen.findByText('Квартиру лучше купить до третьей главы.')).closest(
      'article',
    ) as HTMLElement;
    expect(within(plain).getByRole('button', { name: '1 источник' })).toBeInTheDocument();
    const disputed = screen.getByText('Доля в ограблении зависит от команды.').closest('article') as HTMLElement;
    expect(within(disputed).getByRole('button', { name: '2 источника' })).toBeInTheDocument();
  });

  it('keeps the filters in the address, so a reload lands on the same list', async () => {
    const { router, user } = renderAppAt('/topic/money-ch2');
    await user.click(await screen.findByLabelText('Только то, что можно упустить'));
    expect(router.state.location.search).toBe('?missable=1');
    expect(readFactTexts()).toEqual(['Машина из миссии пропадает после главы.']);
  });

  it('opens with the filters its address names', async () => {
    renderAppAt('/topic/money-ch2?mine=1');
    expect(await screen.findByLabelText('Только моя глава')).toBeChecked();
    expect(readFactTexts()).toEqual([
      'Квартиру лучше купить до третьей главы.',
      'Машина из миссии пропадает после главы.',
    ]);
  });

  it('loads the sources only when the sources disclosure opens, and retries after a failure', async () => {
    const { user } = renderAppAt('/topic/money-ch2');
    const card = (await screen.findByText('Квартиру лучше купить до третьей главы.')).closest('article') as HTMLElement;
    expect(server.requests).not.toContain(SOURCES_FILE);

    server.failing.add(SOURCES_FILE);
    const toggle = within(card).getByRole('button', { name: /источник/ });
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(await within(card).findByRole('alert')).toHaveTextContent('Не удалось загрузить источники.');

    server.failing.clear();
    await user.click(within(card).getByRole('button', { name: 'Повторить' }));
    expect(await within(card).findByRole('link', { name: 'Example guide (откроется в браузере)' })).toHaveAttribute(
      'href',
      'https://example.org/guide',
    );
    expect(
      within(card).getByText(/Уверенность средняя\. Проверено 10 декабря 2026 г\., обновление 930\.087\.001/),
    ).toBeInTheDocument();
    const report = within(card).getByRole('link', { name: 'Сообщить о неточности' });
    expect(new URL(report.getAttribute('href') ?? '').searchParams.get('text')).toBe('Неточность в факте safe-buy: ');
  });

  it('names the sources of each version of a disputed fact', async () => {
    const { user } = renderAppAt('/topic/money-ch2');
    const card = (await screen.findByText('Доля в ограблении зависит от команды.')).closest('article') as HTMLElement;
    await user.click(within(card).getByRole('button', { name: /источник/ }));
    expect(await within(card).findByRole('list', { name: 'За основной вариант' })).toBeInTheDocument();
    const variant = within(card).getByRole('list', { name: 'За вариант "Доля фиксированная."' });
    expect(within(variant).getByRole('link', { name: 'Example forum (откроется в браузере)' })).toBeInTheDocument();
  });

  it('keeps an ending closed until it is tapped, even when every spoiler is allowed', async () => {
    const { user } = renderAppAt('/topic/finale', { language: 'ru', chapter: 'done', spoilerMode: 'all' });
    expect(await screen.findAllByText('Концовка или судьба персонажа.')).toHaveLength(2);
    expect(screen.queryByText('Судьба героя в финале.')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Тема о финале, закрыта от спойлеров');
    await user.click(screen.getByRole('button', { name: 'Показать спойлер 1' }));
    const revealed = screen.getByText('Судьба героя в финале.');
    // The pressed button is gone, so focus lands on what it opened.
    await waitFor(() => expect(revealed.closest('[tabindex="-1"]')).toHaveFocus());
  });

  it('numbers the closed facts on through the sections, so no two buttons share a name', async () => {
    server.hiddenTrophyFacts = new Set(['cheats-toggle-off', 'cheats-entry-method']);
    renderAppAt('/topic/pad-and-codes');
    const buttons = await screen.findAllByRole('button', { name: /^Показать спойлер/ });
    expect(buttons.map((button) => button.textContent)).toEqual(['Показать спойлер 1', 'Показать спойлер 2']);
  });

  it('keeps a fact that names a hidden trophy closed until it is tapped, in every spoiler mode', async () => {
    server.hiddenTrophyFacts = new Set(['safe-buy', 'heist-cut', 'late-twist']);
    const { user } = renderAppAt('/topic/money-ch2', { language: 'ru', chapter: 2, spoilerMode: 'my-chapter' });
    // A later chapter's fact stays the stub that names its chapter.
    expect(await screen.findAllByText(/^Называет скрытый трофей/)).toHaveLength(2);
    expect(screen.getByText('Сюжетное, откроется с главы 3.')).toBeInTheDocument();
    expect(readFactTexts()).toEqual(['Машина из миссии пропадает после главы.']);
    await user.click(screen.getByRole('button', { name: 'Показать спойлер 2' }));
    expect(screen.getByText('Доля в ограблении зависит от команды.')).toBeInTheDocument();
    expect(screen.queryByText('Квартиру лучше купить до третьей главы.')).not.toBeInTheDocument();
    cleanup();
    renderAppAt('/topic/money-ch2', { language: 'ru', chapter: 'done', spoilerMode: 'all' });
    expect(await screen.findAllByText(/^Называет скрытый трофей/)).toHaveLength(3);
  });

  it('says once when every fact of a topic waits for a later chapter, with no filters to use', async () => {
    renderAppAt('/topic/late-money', { language: 'ru', chapter: 2, spoilerMode: 'my-chapter' });
    expect(await screen.findByText('Фактов в теме: 2. Первые откроются с главы 3.')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Фильтры' })).not.toBeInTheDocument();
  });

  it('names a later-chapter topic opened by its address without its title', async () => {
    renderAppAt('/topic/late-money');
    expect(await screen.findByRole('heading', { level: 1, name: 'Сюжетная тема' })).toBeInTheDocument();
    expect(screen.queryByText('Деньги третьей главы')).not.toBeInTheDocument();
  });

  it('offers the chapter filter only to a player inside the story', async () => {
    renderAppAt('/topic/money-ch2', { language: 'ru', chapter: 0, spoilerMode: 'my-chapter' });
    expect(await screen.findByLabelText('Только то, что можно упустить')).toBeInTheDocument();
    expect(screen.queryByLabelText('Только моя глава')).not.toBeInTheDocument();
  });

  it('says so when the filters leave nothing', async () => {
    const { user } = renderAppAt('/topic/money-ch2?mine=1', { language: 'ru', chapter: 1, spoilerMode: 'my-chapter' });
    await user.click(await screen.findByLabelText('Только то, что можно упустить'));
    expect(screen.getByText('Под эти фильтры фактов нет.')).toHaveAttribute('role', 'status');
  });

  it('says the topic has no facts yet, not that the filters hide them, when no filter is on', async () => {
    renderAppAt('/topic/postgame-money');
    expect(await screen.findByText('В этой теме пока нет проверенных фактов.')).toBeInTheDocument();
  });

  it('points the sources button at its panel only while the panel is open', async () => {
    const { user } = renderAppAt('/topic/money-ch2');
    const card = (await screen.findByText('Квартиру лучше купить до третьей главы.')).closest('article') as HTMLElement;
    const button = within(card).getByRole('button', { name: /источник/ });
    expect(button).not.toHaveAttribute('aria-controls');
    await user.click(button);
    const panelId = button.getAttribute('aria-controls') ?? '';
    expect(document.getElementById(panelId)).not.toBeNull();
  });

  it('follows a new bundle to the renamed sources file without asking for the old one again', async () => {
    const { user } = renderAppAt('/topic/money-ch2');
    const card = (await screen.findByText('Квартиру лучше купить до третьей главы.')).closest('article') as HTMLElement;
    server.missing.add(SOURCES_FILE);
    await user.click(within(card).getByRole('button', { name: /источник/ }));
    expect(await within(card).findByRole('alert')).toHaveTextContent('Не удалось загрузить источники.');

    const deployed = 'sources.000000000009.json';
    server.manifest = { ...server.manifest, sources: deployed };
    server.renamed.set(deployed, SOURCES_FILE);
    const oldReads = server.requests.filter((name) => name === SOURCES_FILE).length;
    await user.click(within(card).getByRole('button', { name: 'Повторить' }));
    expect(await within(card).findByRole('link', { name: 'Example guide (откроется в браузере)' })).toBeInTheDocument();
    expect(server.requests).toContain(deployed);
    expect(server.requests.filter((name) => name === SOURCES_FILE).length).toBe(oldReads);
  });

  it('asks again for a sources file the manifest still names', async () => {
    const { user } = renderAppAt('/topic/money-ch2');
    const card = (await screen.findByText('Квартиру лучше купить до третьей главы.')).closest('article') as HTMLElement;
    server.missing.add(SOURCES_FILE);
    await user.click(within(card).getByRole('button', { name: /источник/ }));
    expect(await within(card).findByRole('alert')).toHaveTextContent('Не удалось загрузить источники.');

    const manifestReads = server.requests.filter((name) => name === 'manifest.json').length;
    server.missing.clear();
    await user.click(within(card).getByRole('button', { name: 'Повторить' }));
    expect(await within(card).findByRole('link', { name: 'Example guide (откроется в браузере)' })).toBeInTheDocument();
    expect(server.requests.filter((name) => name === 'manifest.json').length).toBe(manifestReads + 1);
  });

  it('opens a topic with its own tips, the tips of other topics left out', async () => {
    renderAppAt('/topic/money-ch2');
    const tips = await screen.findByRole('list', { name: 'Советы' });
    expect(tips).toHaveTextContent(/^01Совет другой темы\.$/);
  });

  it('shows no tips heading on a topic without tips', async () => {
    renderAppAt('/topic/pad-and-codes');
    await screen.findByRole('group', { name: 'Раздел' });
    expect(screen.queryByRole('heading', { name: 'Советы' })).not.toBeInTheDocument();
  });

  it('splits a long topic by its sections and narrows it to the picked one, kept in the address', async () => {
    const { router, user } = renderAppAt('/topic/pad-and-codes');
    const first = await screen.findByRole('region', { name: 'Как выключить' });
    expect(within(first).getAllByRole('article')).toHaveLength(1);
    expect(screen.getByRole('region', { name: 'Как ввести' })).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Как ввести' }));
    expect(router.state.location.search).toBe('?section=enter');
    expect(readFactTexts()).toEqual(['Код вводится на крестовине с телефоном в руке.']);
    await user.click(screen.getByRole('radio', { name: 'Всё' }));
    expect(router.state.location.search).toBe('');
    expect(readFactTexts()).toHaveLength(2);
  });

  it('shows the whole topic for a section its address names and the guide does not have', async () => {
    renderAppAt('/topic/pad-and-codes?section=renamed');
    expect(await screen.findByRole('radio', { name: 'Всё' })).toBeChecked();
    expect(readFactTexts()).toHaveLength(2);
  });

  it('says so when the filters empty the picked section', async () => {
    renderAppAt('/topic/pad-and-codes?section=enter&missable=1');
    expect(await screen.findByText('Под эти фильтры фактов нет.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Как ввести' })).not.toBeInTheDocument();
  });

  it('offers no sections on a topic that has none', async () => {
    renderAppAt('/topic/money-ch2');
    await screen.findByLabelText('Только моя глава');
    expect(screen.queryByRole('group', { name: 'Раздел' })).not.toBeInTheDocument();
  });

  it('offers a way on from a topic that does not exist', async () => {
    renderAppAt('/topic/nothing-here');
    expect(await screen.findByRole('heading', { level: 1, name: 'Такой страницы нет' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'На главную' })).toHaveAttribute('href', '/');
  });
});
