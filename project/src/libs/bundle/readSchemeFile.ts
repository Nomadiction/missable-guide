import type { BundleLanguage, BundleManifest } from './bundleTypes';

// A manifest from before the drawings were split by language still has one flat list, and a CDN can serve it to the
// new app for a few minutes after a deploy: then there is no drawing, and the screen lists its places without one.
export function readSchemeFile(
  manifest: BundleManifest,
  language: BundleLanguage,
  placeId: string,
): string | undefined {
  const grids: unknown = manifest.maps[language];
  if (typeof grids !== 'object' || grids === null) {
    return undefined;
  }
  const fileName: unknown = (grids as Record<string, unknown>)[placeId];
  return typeof fileName === 'string' ? fileName : undefined;
}
