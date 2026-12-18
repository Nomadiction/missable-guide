// How many items share each key, for lists that show a count per group or per tier.
export function countBy<Item>(items: Item[], readKey: (item: Item) => string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const item of items) {
    const key = readKey(item);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}
