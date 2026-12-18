import { useQuery } from '@tanstack/react-query';

import { QUERY_KEYS } from '../../query/constants/queryKeys';
import type { BundleManifest } from '../bundleTypes';
import { fetchBundleFile } from '../fetchBundleFile';

const MANIFEST_FILE_NAME = 'manifest.json';

export function useManifestApi() {
  return useQuery({
    queryKey: QUERY_KEYS.manifest(),
    // The manifest is the one file that changes under the same name, so it bypasses the HTTP cache.
    queryFn: ({ signal }) => fetchBundleFile<BundleManifest>(MANIFEST_FILE_NAME, signal, 'no-store'),
  });
}
