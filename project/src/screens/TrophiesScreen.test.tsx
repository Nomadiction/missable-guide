import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { installFakeBundleServer } from '../test/fakeBundleServer';
import { renderAppAt } from '../test/renderAppAt';

const CHAPTER_ONE = { language: 'ru', chapter: 1, spoilerMode: 'my-chapter' } as const;
const ALL_SPOILERS = { language: 'ru', chapter: 'done', spoilerMode: 'all' } as const;

describe('trophies', () => {
  beforeEach(() => {
    installFakeBundleServer();
  });

  it('opens from the completion group and lists trophies under their grades, rarest first', async () => {
    const { user } = renderAppAt('/group/completion', CHAPTER_ONE);
    await user.click(await screen.findByRole('link', { name: 'Трофеи' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Трофеи' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      'Платина',
      'Золото',
      'Серебро',
      'Бронза',
    ]);
    // A grade this build cannot name is left out instead of shown under a wrong heading.
    expect(screen.queryByText('Алмазный трофей')).not.toBeInTheDocument();
  });

  it('marks a disputed trophy and links its missions the player may see and the topic of its facts', async () => {
    renderAppAt('/trophies', CHAPTER_ONE);
    const platinum = within(await screen.findByRole('list', { name: 'Платина' }));
    expect(platinum.getByText('Все трофеи')).toBeInTheDocument();
    expect(platinum.getByText('Спорный')).toBeInTheDocument();
    // Its topic's title would tell a later chapter's story, so the topic is not linked yet.
    expect(screen.queryByRole('list', { name: 'Ссылки: Все трофеи' })).not.toBeInTheDocument();
    // Both missions open in later chapters, so at chapter 1 only the topic is linked.
    const links = within(screen.getByRole('list', { name: 'Ссылки: Первая работа' }));
    expect(links.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['/topic/money-ch2']);
    // Every trophy links its topic, so the link names the trophy for a screen reader moving by links.
    expect(links.getByRole('link')).toHaveAccessibleName(/\(к трофею Первая работа\)$/);
  });

  it('links every mission of a trophy once the player may see them', async () => {
    renderAppAt('/trophies', ALL_SPOILERS);
    const links = within(await screen.findByRole('list', { name: 'Ссылки: Первая работа' }));
    expect(links.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/mission/opening',
      '/mission/late-job',
      '/topic/money-ch2',
    ]);
  });

  it('keeps the place of a later chapter trophy without its name', async () => {
    renderAppAt('/trophies', CHAPTER_ONE);
    expect(await screen.findAllByText('Трофей, откроется с главы 3.')).toHaveLength(2);
    expect(screen.queryByText('Поздний трофей')).not.toBeInTheDocument();
    // The chapter comes first: a hidden trophy of a later chapter has no button that would show its name.
    expect(screen.queryByText('Поздний секрет')).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Показать трофей/ }).map((button) => button.textContent)).toEqual([
      'Показать трофей 1',
      'Показать трофей 2',
    ]);
  });

  it('keeps a trophy the game hides closed even with every spoiler allowed, until it is tapped', async () => {
    const { user } = renderAppAt('/trophies', ALL_SPOILERS);
    expect(await screen.findByText('Поздний трофей')).toBeInTheDocument();
    expect(screen.queryByText('Тихий трофей')).not.toBeInTheDocument();
    // Nor its missions: they would tell what the trophy is for.
    expect(screen.queryByRole('list', { name: 'Ссылки: Тихий трофей' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Показать трофей 3' }));
    expect(screen.getByText('Тихий трофей')).toBeInTheDocument();
    const links = within(screen.getByRole('list', { name: 'Ссылки: Тихий трофей' }));
    expect(links.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/mission/opening',
      '/topic/money-ch2',
    ]);
  });

  it('says an ending trophy is about an ending, not that the game hides it', async () => {
    const { user } = renderAppAt('/trophies', ALL_SPOILERS);
    const silver = within(await screen.findByRole('list', { name: 'Серебро' }));
    expect(silver.getByText('Концовка или судьба персонажа.')).toBeInTheDocument();
    expect(silver.queryByText(/Скрытый трофей/)).not.toBeInTheDocument();
    await user.click(silver.getByRole('button', { name: 'Показать трофей 2' }));
    expect(silver.getByText('Трофей финала')).toBeInTheDocument();
  });
});
