import { useQuery } from '@tanstack/react-query';

import { fetchBundleText } from '../../../libs/bundle/fetchBundleText';
import { QUERY_KEYS } from '../../../libs/query/constants/queryKeys';

export function useMapSchemeApi(fileName: string) {
  return useQuery({
    queryKey: QUERY_KEYS.map(fileName),
    queryFn: ({ signal }) => fetchBundleText(fileName, signal),
  });
}
