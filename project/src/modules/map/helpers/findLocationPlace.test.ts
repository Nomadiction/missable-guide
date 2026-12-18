import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { pickById } from '../../../test/pickById';
import { findLocationPlace } from './findLocationPlace';

const byId = (id: string) => pickById(MAIN_FILE.locations, id);

describe('findLocationPlace', () => {
  it('takes the district when the data names one and the region otherwise', () => {
    expect(findLocationPlace(byId('pier-card'))).toBe('old-town');
    expect(findLocationPlace(byId('dock-car'))).toBe('harbor');
  });
});
