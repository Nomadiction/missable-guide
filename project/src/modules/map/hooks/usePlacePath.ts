import { useSearchParams } from 'react-router';

import { buildPath } from '../../../libs/routing/buildPath';

// Builds the address of a place that keeps the map's filters, so the points chosen above stay chosen a level down.
export function usePlacePath(): (placeId: string) => string {
  const [searchParams] = useSearchParams();
  return (placeId) => buildPath('mapPlace', { placeId }, Object.fromEntries(searchParams));
}
