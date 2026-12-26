import type { Entries } from './placeEntries';

// The next part to save, so that an app closed right after any save has every entry in some part. An entry that moves
// is stored in its new part before it leaves the old one. A record renamed at the same time has another id, so nothing
// links its two entries, and parts that lose nothing go first for its sake. Only entries that swap parts, or a renamed
// one that moves to a part losing another, may be missing until the last save.
export function pickPartToSave(stored: Entries[], next: Entries[], waiting: ReadonlySet<number>): number {
  const wanted = new Set(next.flatMap((part) => [...part.keys()]));
  const candidates = [...waiting].map((index) => {
    const lost = [...(stored[index]?.keys() ?? [])].filter((id) => !next[index]?.has(id));
    const isElsewhere = (id: string) => stored.some((part, other) => other !== index && part.has(id));
    return {
      index,
      isLeaving: lost.some((id) => wanted.has(id) && !isElsewhere(id)),
      lost: lost.length,
      gained: [...(next[index]?.keys() ?? [])].filter((id) => !stored[index]?.has(id)).length,
    };
  });
  candidates.sort(
    (one, other) =>
      Number(one.isLeaving) - Number(other.isLeaving) ||
      Number(one.lost > 0) - Number(other.lost > 0) ||
      other.gained - one.gained,
  );
  return candidates[0]?.index ?? 0;
}
