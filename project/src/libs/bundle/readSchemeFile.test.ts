import { describe, expect, it } from 'vitest';

import { MANIFEST, MAP_STATE_FILE, MAP_STATE_FILE_EN } from '../../test/fixtures/bundleFixture';
import type { BundleManifest } from './bundleTypes';
import { readSchemeFile } from './readSchemeFile';

describe('readSchemeFile', () => {
  it('reads the drawing of a place in the given language', () => {
    expect(readSchemeFile(MANIFEST, 'ru', 'state')).toBe(MAP_STATE_FILE);
    expect(readSchemeFile(MANIFEST, 'en', 'state')).toBe(MAP_STATE_FILE_EN);
    expect(readSchemeFile(MANIFEST, 'en', 'nowhere')).toBeUndefined();
  });

  it('finds no drawing in a manifest of the older flat shape', () => {
    const older = { ...MANIFEST, maps: { state: 'map.state.000000000001.svg' } } as unknown as BundleManifest;
    expect(readSchemeFile(older, 'ru', 'state')).toBeUndefined();
  });
});
