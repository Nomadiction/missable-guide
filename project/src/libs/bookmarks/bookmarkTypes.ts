export type BookmarkKind = 'facts' | 'missions';

// Ids by kind, in the order they were added.
export type Bookmarks = Record<BookmarkKind, string[]>;

export const NO_BOOKMARKS: Bookmarks = { facts: [], missions: [] };
