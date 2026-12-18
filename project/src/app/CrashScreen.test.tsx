import { QueryClient } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import { reloadAtStart } from '../libs/routing/reloadAtStart';
import { SETTINGS_KEY } from '../libs/settings/constants/settingsKey';
import { CHAPTER_TWO } from '../test/fixtures/settingsFixture';
import { createMemoryStorage } from '../test/memoryStorage';
import { App } from './App';
import { CrashScreen } from './CrashScreen';

vi.mock('../libs/routing/reloadAtStart', () => ({ reloadAtStart: vi.fn() }));

function BrokenScreen(): never {
  throw new Error('render failed');
}

describe('crash screen', () => {
  it('names the failure in a heading, keeps the unofficial mark and offers the way back', async () => {
    // React reports the caught render error to the console. The test expects it.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const router = createMemoryRouter([{ path: '/', element: <BrokenScreen />, errorElement: <CrashScreen /> }]);
    const storage = createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO) });
    render(<App router={router} queryClient={new QueryClient()} storage={storage} />);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'На этом экране что-то сломалось.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Неофициальный справочник');
    await userEvent.setup().click(screen.getByRole('button', { name: 'На главную' }));
    expect(reloadAtStart).toHaveBeenCalledOnce();
  });
});
