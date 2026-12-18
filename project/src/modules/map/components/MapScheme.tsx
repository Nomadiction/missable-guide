import { useNavigate } from 'react-router';

import { useBundleRetry } from '../../../libs/bundle/useBundleRetry';
import { useStrings } from '../../../libs/i18n/useStrings';
import { ErrorState } from '../../../libs/kit/ErrorState';
import { SchemeFigure } from '../../../libs/kit/SchemeFigure';
import { ScreenSkeleton } from '../../../libs/kit/ScreenSkeleton';
import { useMapSchemeApi } from '../api/useMapSchemeApi';
import { usePlacePath } from '../hooks/usePlacePath';

// About the height of a drawn scheme on a phone, so the list below does not jump when it arrives.
const SCHEME_SKELETON_LINES = 3;

// The scheme of one grid, built at bundle time. A tap on a plate opens that place; the list below it does the same
// for a keyboard and a screen reader, so the picture itself is hidden from them.
export function MapScheme({ fileName, caption }: { fileName: string; caption: string }) {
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
    return <ScreenSkeleton label={strings.loadingMap} lines={SCHEME_SKELETON_LINES} />;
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
