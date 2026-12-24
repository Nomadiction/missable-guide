// The first part of every address under each bottom tab.
export const SECTION_PREFIXES = {
  chapter: ['/chapter', '/mission', '/guide'],
  map: ['/map'],
  reference: [
    '/reference',
    '/group',
    '/topic',
    '/controls',
    '/game-settings',
    '/cheats',
    '/vehicles',
    '/vehicle',
    '/endings',
    '/trophies',
  ],
  progress: ['/progress', '/plan', '/bookmarks'],
} as const;

export type AppSection = keyof typeof SECTION_PREFIXES;
