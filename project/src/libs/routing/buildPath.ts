import { generatePath } from 'react-router';

import { ROUTES, type RouteName } from './constants/routes';

export function buildPath(
  route: RouteName,
  params: Record<string, string> = {},
  search: Record<string, string> = {},
): string {
  const path = generatePath(ROUTES[route], params);
  const query = new URLSearchParams(search).toString();
  return query ? `${path}?${query}` : path;
}
