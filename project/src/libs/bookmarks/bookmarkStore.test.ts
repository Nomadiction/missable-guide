import { describe, expect, it } from 'vitest';

import { createMemoryStorage } from '../../test/memoryStorage';
import { readBookmarks } from './bookmarkStore';
import { BOOKMARKS_KEY } from './constants/bookmarksKey';

describe('readBookmarks', () => {
  it('reads the ids of each kind and drops anything that is not an id', async () => {
    const storage = createMemoryStorage({ [BOOKMARKS_KEY]: '{"facts":["safe-buy",7],"missions":"side-job"}' });
    expect(await readBookmarks(storage)).toEqual({ facts: ['safe-buy'], missions: [] });
  });

  it('counts a value that is not JSON as no bookmarks', async () => {
    const storage = createMemoryStorage({ [BOOKMARKS_KEY]: '{broken' });
    expect(await readBookmarks(storage)).toEqual({ facts: [], missions: [] });
  });
});
