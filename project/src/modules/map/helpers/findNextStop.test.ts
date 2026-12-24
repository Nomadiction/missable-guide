import { expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { pickById } from '../../../test/pickById';
import { findNextStop } from './findNextStop';
import type { DrawnLocation } from '../../../libs/spoilers/selectDrawnLocations';

const base = pickById(MAIN_FILE.locations, 'pier-card');
const ROUTE = ['a', 'b', 'c'].map((id, index): DrawnLocation => ({ ...base, id, x: index * 100, y: 0 }));

it('leads to the next point not ticked, round the end of the route, and says when none is left', () => {
  expect(findNextStop(ROUTE, 'a', new Set())).toMatchObject({
    position: 1,
    total: 3,
    next: { location: { id: 'b' }, distanceM: 100 },
  });
  expect(findNextStop(ROUTE, 'a', new Set(['b']))?.next).toMatchObject({ location: { id: 'c' }, distanceM: 200 });
  expect(findNextStop(ROUTE, 'c', new Set(['b']))?.next?.location.id).toBe('a');
  expect(findNextStop(ROUTE, 'c', new Set(['a', 'b']))?.next).toBeNull();
  expect(findNextStop(ROUTE, 'elsewhere', new Set())).toBeNull();
});
