import type { BundleManifest } from './bundleTypes';

// Whether the manifest still names a file, so a request for it can succeed again.
export function listsBundleFile(manifest: BundleManifest, fileName: string): boolean {
  const mapFiles = Object.values(manifest.maps).flatMap((grids) => Object.values(grids));
  return [...Object.values(manifest.files), manifest.sources, ...mapFiles].includes(fileName);
}
