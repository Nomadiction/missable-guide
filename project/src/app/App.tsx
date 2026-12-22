import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import type { DataRouter } from 'react-router';
// The DOM build of the provider: only it can draw an address at once, which the search field relies on.
import { RouterProvider } from 'react-router/dom';

import { BookmarksProvider } from '../libs/bookmarks/BookmarksProvider';
import { ProgressProvider } from '../libs/progress/ProgressProvider';
import { SettingsProvider } from '../libs/settings/SettingsProvider';
import type { KeyValueStorage } from '../libs/storage/keyValueStorage';

export interface AppProps {
  router: DataRouter;
  queryClient: QueryClient;
  storage: KeyValueStorage;
}

// The entry point and the tests mount the same tree with their own router.
export function App({ router, queryClient, storage }: AppProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <SettingsProvider storage={storage}>
        <ProgressProvider storage={storage}>
          <BookmarksProvider storage={storage}>
            <RouterProvider router={router} />
          </BookmarksProvider>
        </ProgressProvider>
      </SettingsProvider>
    </QueryClientProvider>
  );
}
