import type { Fact, MainFile, Mission } from '../bundle/bundleTypes';
import type { Bookmarks } from './bookmarkTypes';

export interface BookmarkedRecords {
  missions: Mission[];
  facts: Fact[];
  // Ids the bundle no longer has: a fact sent back for a recheck, or a record removed or renamed without a replacement.
  gone: Bookmarks;
}

// The bookmarked records in the order they were added, and the ids the bundle no longer has.
export function selectBookmarkedRecords(bookmarks: Bookmarks, data: MainFile): BookmarkedRecords {
  const missionsById = new Map(data.missions.map((mission) => [mission.id, mission]));
  const factsById = new Map(data.facts.map((fact) => [fact.id, fact]));
  return {
    missions: bookmarks.missions.flatMap((id) => missionsById.get(id) ?? []),
    facts: bookmarks.facts.flatMap((id) => factsById.get(id) ?? []),
    gone: {
      missions: bookmarks.missions.filter((id) => !missionsById.has(id)),
      facts: bookmarks.facts.filter((id) => !factsById.has(id)),
    },
  };
}
