import { describe, expect, it } from 'vitest';

import { SOURCES } from '../../test/fixtures/bundleFixture';
import { countBy } from './countBy';

describe('countBy', () => {
  it('counts the items that share each key', () => {
    expect(Object.fromEntries(countBy(SOURCES.sources, (source) => source.tier))).toEqual({ A: 1, B: 1, C: 4, D: 1 });
  });
});
