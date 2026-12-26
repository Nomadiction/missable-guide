// A record as text that is the same whatever order its ids stand in. A record kept in several values comes back in the
// order of those values, and it is still the one that was sent.
export function buildOrderFreeText(record: unknown): string {
  return JSON.stringify(record, (_, value: unknown) => {
    if (Array.isArray(value)) {
      return [...(value as unknown[])].sort();
    }
    if (typeof value === 'object' && value !== null) {
      return Object.fromEntries(Object.entries(value).sort(([one], [other]) => (one < other ? -1 : 1)));
    }
    return value;
  });
}
