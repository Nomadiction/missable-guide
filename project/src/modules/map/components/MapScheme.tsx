import { useNavigate } from 'react-router';

import { useBundleRetry } from '../../../libs/bundle/useBundleRetry';
import { useStrings } from '../../../libs/i18n/useStrings';
import { ErrorState } from '../../../libs/kit/ErrorState';
import { SchemeFigure } from '../../../libs/kit/SchemeFigure';
import { SchemeSkeleton } from '../../../libs/kit/SchemeSkeleton';
import { ScreenSkeleton } from '../../../libs/kit/ScreenSkeleton';
import { useMapSchemeApi } from '../api/useMapSchemeApi';
import { usePlacePath } from '../hooks/usePlacePath';

// Stands in only when the manifest has no height for the drawing, which an older manifest lacks.
const SCHEME_SKELETON_LINES = 3;

// The scheme of one grid, built at bundle time. A tap on a plate opens that place; the list below it does the same
// for a keyboard and a screen reader, so the picture itself is hidden from them.
export interface MapSchemeProps {
  fileName: string;
  caption: string;
  height: number | undefined;
}

export function MapScheme({ fileName, caption, height }: MapSchemeProps) {
  const strings = useStrings();
  const navigate = useNavigate();
  const buildPlacePath = usePlacePath();
  const scheme = useMapSchemeApi(fileName);
  const retryAfter = useBundleRetry();
  if (scheme.error) {
    const error = scheme.error;
    return (
      <ErrorState
        message={strings.mapSchemeFailed}
        retryLabel={strings.retry}
        onRetry={() => retryAfter(error, scheme.refetch)}
      />
    );
  }
  if (!scheme.data) {
    return height === undefined ? (
      <ScreenSkeleton label={strings.loadingMap} lines={SCHEME_SKELETON_LINES} />
    ) : (
      <SchemeSkeleton label={strings.loadingMap} caption={caption} height={height} />
    );
  }
  return (
    <SchemeFigure
      markup={scheme.data}
      caption={caption}
      widerHint={strings.schemeWiderHint}
      onPick={(placeId) => void navigate(buildPlacePath(placeId))}
    />
  );
}
