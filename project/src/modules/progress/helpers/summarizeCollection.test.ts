import { expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { pickById } from '../../../test/pickById';
import { summarizeCollection } from './summarizeCollection';

it('measures a collection by what 100% asks for, and one it does not ask for by its size', () => {
  const summarize = (id: string, count: number) =>
    summarizeCollection({ category: pickById(MAIN_FILE.collectibles, id), sets: [] }, { [id]: count });
  expect(summarize('flamingos', 7)).toMatchObject({ unit: 'items', have: 7, target: 100 });
  expect(summarize('murals', 2)).toEqual({ unit: 'items', have: 2, target: 5 });
});
