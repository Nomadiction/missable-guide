import type { BundleManifest } from './bundleTypes';

// A manifest built before the heights were added can reach the new app for a few minutes after a deploy, as with
// readSchemeFile: then the screen waits with a short skeleton instead.
export function readSchemeHeight(manifest: BundleManifest, placeId: string): number | undefined {
  const heights: unknown = manifest.map_heights;
  if (typeof heights !== 'object' || heights === null) {
    return undefined;
  }
  const height: unknown = (heights as Record<string, unknown>)[placeId];
  return typeof height === 'number' && height > 0 ? height : undefined;
}
