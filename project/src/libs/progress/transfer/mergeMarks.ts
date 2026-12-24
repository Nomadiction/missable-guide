import type { SavedMarks } from './savedMarks';

// Both sets of marks together. Nothing marked on either side is lost, so a wrong code cannot erase progress.
export function mergeMarks(own: SavedMarks, added: SavedMarks): SavedMarks {
  return {
    counts: joinNumbers(own.counts, added.counts, Math.max),
    missions: joinIds(own.missions, added.missions),
    facts: joinIds(own.facts, added.facts),
    locations: joinIds(own.locations, added.locations),
    // A bit per step, so the steps ticked on both sides are the bits of both.
    steps: joinNumbers(own.steps, added.steps, (one, other) => one | other),
  };
}

function joinIds(own: string[], added: string[]): string[] {
  return [...new Set([...own, ...added])];
}

function joinNumbers(
  own: Record<string, number>,
  added: Record<string, number>,
  join: (one: number, other: number) => number,
): Record<string, number> {
  const joined = { ...own };
  for (const [id, number] of Object.entries(added)) {
    joined[id] = join(joined[id] ?? 0, number);
  }
  return joined;
}
