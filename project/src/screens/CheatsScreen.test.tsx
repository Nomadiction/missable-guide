import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { installFakeBundleServer } from '../test/fakeBundleServer';
import { renderAppAt } from '../test/renderAppAt';

describe('cheats', () => {
  beforeEach(() => {
    installFakeBundleServer();
  });

  it('warns about trophies and saves before how to enter a code and the codes', async () => {
    renderAppAt('/cheats');
    expect(await screen.findByRole('heading', { level: 1, name: 'Чит-коды' })).toBeInTheDocument();
    const warning = await screen.findByText('Включённый код до конца сессии отключает трофеи.');
    const howTo = screen.getByRole('heading', { level: 2, name: 'Как вводить' });
    expect(warning.compareDocumentPosition(howTo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText(/отключает сохранение/)).toBeInTheDocument();
    expect(screen.getByText('Код вводится на крестовине с телефоном в руке.')).toBeInTheDocument();
  });

  it('lists each code with its name, buttons in words and what opens it', async () => {
    renderAppAt('/cheats');
    const codes = (await screen.findByRole('list', { name: 'Коды' })) as HTMLElement;
    const [money, tank] = within(codes)
      .getAllByRole('listitem')
      .filter((item) => item.parentElement === codes);
    expect(money).toHaveTextContent('Деньги');
    expect(money).toHaveTextContent('Сразу даёт $250000.');
    expect(money).toHaveTextContent('Комбинация: вверх, вправо, вниз, влево');
    expect(money).toHaveTextContent('Открывается: После финала сюжета.');
    expect(tank).toHaveTextContent('Комбинация: влево, вверх, круг');
    expect(within(tank as HTMLElement).getByRole('list', { name: 'Пометки' })).toHaveTextContent('Спорный');
    // The mark alone says nothing of the dispute, so it leads to the fact that does.
    const dispute = within(codes).getByRole('link', { name: 'В чём расходятся источники Танк' });
    expect(dispute).toHaveAttribute('href', '/topic/money-ch2');
  });
});
