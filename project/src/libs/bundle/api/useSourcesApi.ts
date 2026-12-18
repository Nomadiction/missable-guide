import { useQuery } from '@tanstack/react-query';

import type { SourcesFile } from '../bundleTypes';
import { fetchBundleFile } from '../fetchBundleFile';
import { QUERY_KEYS } from '../../query/constants/queryKeys';

export function useSourcesApi(fileName: string) {
  return useQuery({
    queryKey: QUERY_KEYS.sources(fileName),
    queryFn: ({ signal }) => fetchBundleFile<SourcesFile>(fileName, signal),
    select: (file) => new Map(file.sources.map((source) => [source.id, source])),
  });
}
