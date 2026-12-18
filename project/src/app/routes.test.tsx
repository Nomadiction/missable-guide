import type { RouteObject } from 'react-router';
import { describe, expect, it } from 'vitest';

import { ROUTES } from '../libs/routing/constants/routes';
import { KitScreen } from '../screens/KitScreen';
import { APP_ROUTES, listAppRoutes } from './routes';

function listPaths(routes: RouteObject[]): string[] {
  return routes.flatMap((route) => [...(route.path ? [route.path] : []), ...listPaths(route.children ?? [])]);
}

describe('app routes', () => {
  it('leave the kit reference out of the release build and keep it for development and e2e', () => {
    expect(listPaths(listAppRoutes(null))).not.toContain(ROUTES.kit);
    expect(listPaths(listAppRoutes(<KitScreen />))).toContain(ROUTES.kit);
  });

  it('keep the kit reference in the routes the app runs in development', () => {
    expect(listPaths(APP_ROUTES)).toContain(ROUTES.kit);
  });
});
