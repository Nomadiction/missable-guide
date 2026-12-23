// One letter matches half the guide, so search starts from two.
const MIN_QUERY_LENGTH = 2;

export function isQueryTooShort(query: string): boolean {
  return query.trim().length < MIN_QUERY_LENGTH;
}
