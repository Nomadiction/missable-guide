import type { PatchInfo } from '../../../libs/bundle/bundleTypes';

// Newest first, as a feed reads. Two patches of one day go by id, also descending.
export function sortPatchesNewestFirst(patches: PatchInfo[]): PatchInfo[] {
  return [...patches].sort(
    (one, other) => other.released_at.localeCompare(one.released_at) || other.id.localeCompare(one.id),
  );
}
