// Returns the parts with exactly these ids. An id stays in the part that holds it, so a mark changes one part only, and
// a new id goes to the first part with room for it as JSON, or to a new part.
export function placeIds(parts: string[][], ids: string[], capacity: number): string[][] {
  const wanted = new Set(ids);
  const placed = parts.map((part) => part.filter((id) => wanted.has(id)));
  const held = new Set(placed.flat());
  for (const id of ids.filter((candidate) => !held.has(candidate))) {
    const roomy = placed.find((part) => JSON.stringify([...part, id]).length <= capacity);
    if (roomy) {
      roomy.push(id);
    } else {
      placed.push([id]);
    }
  }
  return placed;
}
