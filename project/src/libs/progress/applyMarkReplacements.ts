import type { IdReplacement } from '../bundle/bundleTypes';

// Moves the marks of renamed records of one kind. The same list comes back when no replacement touches it.
export function applyMarkReplacements(ids: string[], kind: string, replacements: IdReplacement[]): string[] {
  let next = ids;
  for (const replacement of replacements) {
    if (replacement.kind !== kind || !next.includes(replacement.old)) {
      continue;
    }
    const rest = next.filter((id) => id !== replacement.old);
    next = rest.includes(replacement.new) ? rest : [...rest, replacement.new];
  }
  return next;
}
