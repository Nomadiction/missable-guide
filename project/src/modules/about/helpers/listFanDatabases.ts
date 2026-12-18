import type { Source } from '../../../libs/bundle/bundleTypes';
import type { SourceTier } from '../../../libs/bundle/constants/sourceTiers';
import { findHost } from './findHost';

export interface FanDatabase {
  name: string;
  url: string;
  sourceCount: number;
}

// Fan bases are the sources of tier C.
const FAN_TIER: SourceTier = 'C';

// One line per fan site, the most used first. A site with several pages links to its home, a site with one page
// links to that page, such as the gtadb data on GitHub.
export function listFanDatabases(sources: Source[]): FanDatabase[] {
  const bySite = new Map<string, Source[]>();
  for (const source of sources.filter((candidate) => candidate.tier === FAN_TIER)) {
    const host = findHost(source.url);
    bySite.set(host, [...(bySite.get(host) ?? []), source]);
  }
  return [...bySite.values()]
    .flatMap(([first, ...rest]) =>
      first
        ? [
            {
              name: pickCommonName([first, ...rest]),
              url: rest.length === 0 ? first.url : new URL(first.url).origin,
              sourceCount: rest.length + 1,
            },
          ]
        : [],
    )
    .sort((one, other) => other.sourceCount - one.sourceCount);
}

// Sources name the site before a comma ("NiaDB, Collectibles"), and the name most pages use wins.
function pickCommonName(pages: Source[]): string {
  const counts = new Map<string, number>();
  for (const page of pages) {
    const name = page.name.split(',')[0]?.trim() ?? page.name;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  let best = '';
  let bestCount = 0;
  for (const [name, count] of counts) {
    if (count > bestCount) {
      best = name;
      bestCount = count;
    }
  }
  return best;
}
