import { useQueryClient } from '@tanstack/react-query';

import { QUERY_KEYS } from '../query/constants/queryKeys';
import { BundleRequestError } from './BundleRequestError';
import type { BundleManifest } from './bundleTypes';
import { listsBundleFile } from './listsBundleFile';

const NOT_FOUND = 404;

// After a 404 (a deploy removed the hashed file) the retry rereads the manifest and asks again only for a file it
// still names: a renamed file comes under its new key. Any other failure repeats the same request.
export function useBundleRetry(): (error: Error, refetch: () => Promise<unknown>) => void {
  const queryClient = useQueryClient();
  return (error, refetch) => {
    if (!(error instanceof BundleRequestError && error.status === NOT_FOUND)) {
      void refetch();
      return;
    }
    void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.manifest() }).then(() => {
      const manifest = queryClient.getQueryData<BundleManifest>(QUERY_KEYS.manifest());
      if (manifest && listsBundleFile(manifest, error.fileName)) {
        void refetch();
      }
    });
  };
}
