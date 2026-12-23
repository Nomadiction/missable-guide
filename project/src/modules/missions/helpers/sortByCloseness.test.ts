import { expect, it } from 'vitest';

import type { Mission } from '../../../libs/bundle/bundleTypes';
import { sortByCloseness } from './sortByCloseness';

it('puts the facts few missions share first and keeps the order of the rest', () => {
  const missions = [['list', 'own', 'pair', 'also-own'], ['list', 'pair'], ['list']].map(
    (facts) => ({ facts }) as Mission,
  );
  expect(sortByCloseness(['list', 'own', 'pair', 'also-own'], missions)).toEqual(['own', 'also-own', 'pair', 'list']);
});
