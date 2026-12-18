import { SECTION_PREFIXES, type AppSection } from './constants/sections';

// The tab an address belongs to, so a mission lights up "Chapter" and a topic lights up "Guide". Search and
// settings belong to no tab.
export function findSection(pathname: string): AppSection | null {
  if (pathname === '/') {
    return 'chapter';
  }
  const first = `/${pathname.split('/')[1] ?? ''}`;
  const sections = Object.keys(SECTION_PREFIXES) as AppSection[];
  return sections.find((section) => (SECTION_PREFIXES[section] as readonly string[]).includes(first)) ?? null;
}
