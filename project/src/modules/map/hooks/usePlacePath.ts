import { useSearchParams } from 'react-router';

import { buildPath } from '../../../libs/routing/buildPath';
import { SEARCH_PARAMS } from '../../../libs/routing/constants/routes';

// Builds the address of a place that keeps the map's filters, so the points chosen above stay chosen a level down.
// The typed name and the picked point stay behind: they belong to the map they were used on.
export function usePlacePath(): (placeId: string) => string {
  const [searchParams] = useSearchParams();
  return (placeId) => {
    const filters = new URLSearchParams(searchParams);
    filters.delete(SEARCH_PARAMS.query);
    filters.delete(SEARCH_PARAMS.point);
    return buildPath('mapPlace', { placeId }, Object.fromEntries(filters));
  };
}
