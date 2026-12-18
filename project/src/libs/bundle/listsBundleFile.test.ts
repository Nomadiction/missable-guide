import { describe, expect, it } from 'vitest';

import { MANIFEST, MAP_STATE_FILE_EN, SOURCES_FILE } from '../../test/fixtures/bundleFixture';
import { listsBundleFile } from './listsBundleFile';

describe('listsBundleFile', () => {
  it('knows the sources and the drawings of either language', () => {
    expect(listsBundleFile(MANIFEST, SOURCES_FILE)).toBe(true);
    expect(listsBundleFile(MANIFEST, MAP_STATE_FILE_EN)).toBe(true);
    expect(listsBundleFile(MANIFEST, 'map.ru.state.ffffffffffff.svg')).toBe(false);
  });
});
