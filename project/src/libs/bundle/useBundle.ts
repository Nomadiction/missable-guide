import type { BundleLanguage, BundleManifest, MainFile } from './bundleTypes';
import { useMainFileApi } from './api/useMainFileApi';
import { useManifestApi } from './api/useManifestApi';
import { useBundleRetry } from './useBundleRetry';

export type BundleState =
  | { status: 'pending' }
  | { status: 'error'; error: Error; retry: () => void }
  | { status: 'ready'; manifest: BundleManifest; data: MainFile };

export function useBundle(language: BundleLanguage): BundleState {
  const manifest = useManifestApi();
  const mainFile = useMainFileApi(manifest.data?.files[language]);
  const retryAfter = useBundleRetry();
  const manifestError = manifest.error;
  const mainFileError = mainFile.error;
  if (manifestError) {
    return {
      status: 'error',
      error: manifestError,
      retry: () => retryAfter(manifestError, manifest.refetch),
    };
  }
  if (mainFileError) {
    return {
      status: 'error',
      error: mainFileError,
      retry: () => retryAfter(mainFileError, mainFile.refetch),
    };
  }
  if (!manifest.data || !mainFile.data) {
    return { status: 'pending' };
  }
  return { status: 'ready', manifest: manifest.data, data: mainFile.data };
}
