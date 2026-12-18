import { use } from 'react';

import { BookmarksContext, type BookmarksContextValue } from './BookmarksContext';

export function useBookmarks(): BookmarksContextValue {
  const context = use(BookmarksContext);
  if (!context) {
    throw new Error('useBookmarks needs a BookmarksProvider above it.');
  }
  return context;
}
