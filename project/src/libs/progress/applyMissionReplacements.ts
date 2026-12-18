import type { IdReplacement } from '../bundle/bundleTypes';
import { MISSION_KIND } from './constants/replacementKinds';

// Moves the done mark of a renamed mission to its new id. Returns the same list when no replacement touches it.
export function applyMissionReplacements(missionIds: string[], replacements: IdReplacement[]): string[] {
  let next = missionIds;
  for (const replacement of replacements) {
    if (replacement.kind !== MISSION_KIND || !next.includes(replacement.old)) {
      continue;
    }
    const rest = next.filter((missionId) => missionId !== replacement.old);
    next = rest.includes(replacement.new) ? rest : [...rest, replacement.new];
  }
  return next;
}
