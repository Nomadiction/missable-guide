import { render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { createMemoryStorage } from '../../test/memoryStorage';
import type { BookmarksContextValue } from './BookmarksContext';
import { BookmarksProvider } from './BookmarksProvider';
import { useBookmarks } from './useBookmarks';

describe('BookmarksProvider', () => {
  it('writes nothing while the stored bookmarks could not be read, so they are not erased', async () => {
    const storage = {
      ...createMemoryStorage(),
      getItem: () => Promise.reject(new Error('offline')),
      setItem: vi.fn(() => Promise.resolve()),
    };
    const seen: { current: BookmarksContextValue | null } = { current: null };
    function Probe() {
      seen.current = useBookmarks();
      return null;
    }
    render(
      <BookmarksProvider storage={storage}>
        <Probe />
      </BookmarksProvider>,
    );
    await waitFor(() => expect(seen.current?.status).toBe('failed'));
    expect(seen.current?.toggleBookmark('facts', 'safe-buy')).toBe(false);
    await Promise.resolve();
    expect(storage.setItem).not.toHaveBeenCalled();
  });
});
