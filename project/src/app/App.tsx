import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { RouterProvider, type DataRouter } from 'react-router';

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
