import type { PatchInfo } from './bundleTypes';

export function mapPatchTitles(patches: PatchInfo[]): Map<string, string> {
  return new Map(patches.map((patch) => [patch.id, patch.name]));
}
