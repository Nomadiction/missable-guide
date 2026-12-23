import { useSearchParams } from 'react-router';

import { buildPath } from '../../../libs/routing/buildPath';
import { SEARCH_PARAMS } from '../../../libs/routing/constants/routes';

// Builds the address of a place that keeps the map's filters, so the points chosen above stay chosen a level down.
// The typed name stays behind: it led to the place and has done its work.
export function usePlacePath(): (placeId: string) => string {
  const [searchParams] = useSearchParams();
  return (placeId) => {
    const filters = new URLSearchParams(searchParams);
    filters.delete(SEARCH_PARAMS.query);
    return buildPath('mapPlace', { placeId }, Object.fromEntries(filters));
  };
}
