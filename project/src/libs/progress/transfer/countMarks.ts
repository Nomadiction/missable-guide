import type { SavedMarks } from './savedMarks';

// How many things the player marked, for a message that shows a code did its work.
export function countMarks({ counts, missions, facts, locations, steps }: SavedMarks): number {
  const collected = Object.values(counts).reduce((sum, count) => sum + count, 0);
  return collected + missions.length + facts.length + locations.length + Object.keys(steps).length;
}
