import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { QUERY_KEYS } from '../../query/constants/queryKeys';
import type { MainFile } from '../bundleTypes';
import { fetchBundleFile } from '../fetchBundleFile';

export function useMainFileApi(fileName: string | undefined) {
  return useQuery({
    queryKey: QUERY_KEYS.mainFile(fileName ?? ''),
    queryFn: ({ signal }) => fetchBundleFile<MainFile>(fileName ?? '', signal),
    enabled: fileName !== undefined,
    // A language switch keeps the current screen in place until the other language arrives, so no form is reset.
    placeholderData: keepPreviousData,
  });
}
