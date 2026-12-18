import { describe, expect, it } from 'vitest';

import { MANIFEST } from '../../test/fixtures/bundleFixture';
import type { BundleManifest } from './bundleTypes';
import { readSchemeHeight } from './readSchemeHeight';

describe('readSchemeHeight', () => {
  it('reads the height of a grid drawing', () => {
    expect(readSchemeHeight(MANIFEST, 'state')).toBe(80);
    expect(readSchemeHeight(MANIFEST, 'nowhere')).toBeUndefined();
  });

  it('finds no height in a manifest built before the heights were added', () => {
    const older = { ...MANIFEST, map_heights: undefined } as unknown as BundleManifest;
    expect(readSchemeHeight(older, 'state')).toBeUndefined();
  });
});
