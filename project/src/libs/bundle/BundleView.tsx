import type { ReactNode } from 'react';

import { useStrings } from '../i18n/useStrings';
import { ErrorState } from '../kit/ErrorState';
import { ScreenSkeleton } from '../kit/ScreenSkeleton';
import type { BundleLanguage, BundleManifest, MainFile } from './bundleTypes';
import { useBundle } from './useBundle';

export interface ReadyBundle {
  manifest: BundleManifest;
  data: MainFile;
}

export interface BundleViewProps {
  language: BundleLanguage;
  // Bars of the wait, so a screen with content below can hold about the height of what comes.
  skeletonLines?: number;
  children: (bundle: ReadyBundle) => ReactNode;
}

// The screen-level wait and failure of the guide's data, the same on every screen that reads it.
export function BundleView({ language, skeletonLines, children }: BundleViewProps) {
  const strings = useStrings();
  const bundle = useBundle(language);
  if (bundle.status === 'pending') {
    return <ScreenSkeleton label={strings.loadingGuide} lines={skeletonLines} />;
  }
  if (bundle.status === 'error') {
    return <ErrorState message={strings.guideFailed} retryLabel={strings.retry} onRetry={bundle.retry} />;
  }
  return children(bundle);
}
