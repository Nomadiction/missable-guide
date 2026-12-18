import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { pickById } from '../../../test/pickById';
import { countTowardHundred } from './countTowardHundred';

const flamingos = pickById(MAIN_FILE.collectibles, 'flamingos');

describe('countTowardHundred', () => {
  it('counts up to the target and stops there', () => {
    expect(countTowardHundred(flamingos, [], { flamingos: 40 })).toBe(40);
    expect(countTowardHundred(flamingos, [], { flamingos: 120 })).toBe(100);
  });
});
