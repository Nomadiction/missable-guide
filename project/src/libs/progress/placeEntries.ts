// What a record holds, by id: the number under it, or 1 for a done mark.
export type Entries = ReadonlyMap<string, number>;

// Splits the entries over parts none of which is too long. An entry stays in the part that holds it, so a mark changes
// one part only. A new one, or one its part has no room for any more, goes to the first part with room or a new part.
export function placeEntries(parts: Entries[], entries: Entries, checkFits: (part: Entries) => boolean): Entries[] {
  const homeless = new Map(entries);
  const placed = parts.map((part) => {
    const kept = new Map([...homeless].filter(([id]) => part.has(id)));
    while (!checkFits(kept)) {
      kept.delete([...kept.keys()].at(-1) ?? '');
    }
    kept.forEach((_, id) => homeless.delete(id));
    return kept;
  });
  for (const [id, number] of homeless) {
    const roomy = placed.find((part) => checkFits(new Map([...part, [id, number]])));
    if (roomy) {
      roomy.set(id, number);
    } else {
      placed.push(new Map([[id, number]]));
    }
  }
  return placed;
}
