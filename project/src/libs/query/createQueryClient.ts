import { onlineManager, QueryClient } from '@tanstack/react-query';

import { BundleRequestError } from '../bundle/BundleRequestError';

const MAX_NETWORK_RETRIES = 1;

declare module '@tanstack/react-query' {
  interface Register {
    defaultError: BundleRequestError | Error;
  }
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Bundle files are named by their content hash, so a file once read never changes. The manifest has no hash
        // and is read once per launch: a release that lands mid-session shows on the next opening.
        staleTime: Number.POSITIVE_INFINITY,
        // One retry covers a dropped mobile connection. A missing file (4xx) will not appear on a second try, and offline
        // a retry would pause for the network, leaving a skeleton instead of the error with its retry button.
        retry: (failureCount, error) =>
          onlineManager.isOnline() &&
          failureCount < MAX_NETWORK_RETRIES &&
          !(error instanceof BundleRequestError && error.status < 500),
        refetchOnWindowFocus: false,
        // Offline the service worker may still answer from kept files, so the first request goes out instead of pausing.
        networkMode: 'offlineFirst',
      },
    },
  });
}
