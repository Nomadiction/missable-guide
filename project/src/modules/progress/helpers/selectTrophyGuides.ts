import type { Guide, MainFile } from '../../../libs/bundle/bundleTypes';
import { TROPHY_TOPIC_ID } from '../constants/planTopics';

// The guides that earn a trophy: those of the trophy topic, and those of any topic that end in a fact a trophy rests
// on.
export function selectTrophyGuides({ guides, trophies }: Pick<MainFile, 'guides' | 'trophies'>): Guide[] {
  const trophyFactIds = new Set(trophies.flatMap(({ facts }) => facts));
  return guides.filter(
    ({ topic, mark }) => topic === TROPHY_TOPIC_ID || (mark.kind === 'fact' && trophyFactIds.has(mark.id)),
  );
}
