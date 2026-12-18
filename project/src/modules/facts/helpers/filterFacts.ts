import type { Fact } from '../../../libs/bundle/bundleTypes';
import { readStoryChapter } from '../../../libs/settings/readStoryChapter';
import type { PlayerChapter } from '../../../libs/settings/settingsTypes';

export interface FactFilters {
  onlyMissable: boolean;
  onlyMyChapter: boolean;
}

// "My chapter" means the chapter a fact applies from, so it is off before the story starts and after it ends.
export function filterFacts(facts: Fact[], filters: FactFilters, chapter: PlayerChapter): Fact[] {
  const myChapter = readStoryChapter(chapter);
  return facts.filter(
    (fact) =>
      (!filters.onlyMissable || fact.missable) &&
      (!filters.onlyMyChapter || myChapter === null || fact.from_chapter === myChapter),
  );
}
