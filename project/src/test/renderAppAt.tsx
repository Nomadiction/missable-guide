import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';

import { App } from '../app/App';
import { APP_ROUTES } from '../app/routes';
import { createQueryClient } from '../libs/query/createQueryClient';
import { SETTINGS_KEY } from '../libs/settings/constants/settingsKey';
import type { AppSettings } from '../libs/settings/settingsTypes';
import { CHAPTER_TWO } from './fixtures/settingsFixture';
import { createMemoryStorage } from './memoryStorage';

// The whole app at an address, with the providers of the entry point and a memory router instead of the hash one.
export function renderAppAt(
  path: string,
  settings: AppSettings | null = CHAPTER_TWO,
  storage = createMemoryStorage(settings ? { [SETTINGS_KEY]: JSON.stringify(settings) } : {}),
) {
  const router = createMemoryRouter(APP_ROUTES, { initialEntries: [path] });
  // The production client with no retries: a failing request shows its error at once, not after the back-off.
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({ queries: { ...queryClient.getDefaultOptions().queries, retry: false } });
  const user = userEvent.setup();
  render(<App router={router} queryClient={queryClient} storage={storage} />);
  return { router, storage, user };
}
