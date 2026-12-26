import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { installFakeBundleServer } from '../test/fakeBundleServer';
import { renderAppAt } from '../test/renderAppAt';

const ALL_SPOILERS = { language: 'ru', chapter: 'done', spoilerMode: 'all' } as const;

describe('endings', () => {
  beforeEach(() => {
    installFakeBundleServer();
  });

  it('keeps every ending closed, even with every spoiler allowed, and opens only the one tapped', async () => {
    const { user } = renderAppAt('/group/story', ALL_SPOILERS);
    await user.click(await screen.findByRole('link', { name: 'Концовки' }));
    expect(await screen.findAllByRole('button', { name: /Открыть концовку/ })).toHaveLength(2);
    expect(screen.queryByText(/Хорошая концовка|Плохая концовка|Кирк погибает/)).not.toBeInTheDocument();
    // Closed cards tell nothing but their number, which keeps them apart.
    expect(screen.getByText('Концовка 1')).toBeInTheDocument();
    expect(screen.getByText('Концовка 2')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Открыть концовку 1' }));
    expect(screen.getByRole('heading', { name: 'Хорошая концовка' })).toBeInTheDocument();
    const needs = screen.getByRole('list', { name: 'Что нужно: Хорошая концовка' });
    expect(
      within(needs)
        .getAllByRole('listitem')
        .map((row) => row.textContent),
    ).toEqual(['Спасти Кирка в последней главе.', 'Накопить миллион.']);
    expect(screen.getByText('Герои уезжают из города.')).toBeInTheDocument();
    expect(screen.queryByText(/Плохая концовка|Кирк погибает/)).not.toBeInTheDocument();
  });

  it('shows the own facts of an opened ending at once and keeps a fact shared by several endings closed apart', async () => {
    const { user } = renderAppAt('/endings', ALL_SPOILERS);
    await user.click(await screen.findByRole('button', { name: 'Открыть концовку 1' }));
    expect(screen.getByText('Для хорошей концовки нужен миллион.')).toBeInTheDocument();
    // The shared fact names the condition of another ending, so opening this one does not open it.
    expect(screen.queryByText('Судьба героя в финале.')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Общее для нескольких концовок' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Показать спойлер 1' }));
    expect(screen.getByText('Судьба героя в финале.')).toBeInTheDocument();
  });
});
