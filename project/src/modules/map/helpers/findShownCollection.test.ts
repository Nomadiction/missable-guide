import { describe, expect, it } from 'vitest';

import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../../../test/fixtures/settingsFixture';
import { findShownCollection } from './findShownCollection';

describe('findShownCollection', () => {
  it('finds the collection the address names', () => {
    expect(findShownCollection(MAIN_FILE.collectibles, 'cards', CHAPTER_TWO)?.id).toBe('cards');
  });

  it('leaves out a later collection, whose name the filter notice would say', () => {
    expect(findShownCollection(MAIN_FILE.collectibles, 'murals', CHAPTER_TWO)).toBeUndefined();
  });

  it('finds nothing for no collection and for an unknown one', () => {
    expect(findShownCollection(MAIN_FILE.collectibles, null, CHAPTER_TWO)).toBeUndefined();
    expect(findShownCollection(MAIN_FILE.collectibles, 'gone', CHAPTER_TWO)).toBeUndefined();
  });
});
