import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { QUERY_KEYS } from '../../query/constants/queryKeys';
import type { MainFile } from '../bundleTypes';
import { fetchBundleFile } from '../fetchBundleFile';

export function useMainFileApi(fileName: string | undefined) {
  return useQuery({
    queryKey: QUERY_KEYS.mainFile(fileName ?? ''),
    // A bundle kept offline from before the guides has no list of them.
    queryFn: async ({ signal }): Promise<MainFile> => {
      const file = await fetchBundleFile<Omit<MainFile, 'guides'> & Partial<MainFile>>(fileName ?? '', signal);
      return { ...file, guides: file.guides ?? [] };
    },
    enabled: fileName !== undefined,
    // A language switch keeps the current screen in place until the other language arrives, so no form is reset.
    placeholderData: keepPreviousData,
  });
}
