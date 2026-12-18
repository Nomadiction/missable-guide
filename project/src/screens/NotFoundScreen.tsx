import { useStrings } from '../libs/i18n/useStrings';
import { LinkRow } from '../libs/kit/LinkRow';
import { RowList } from '../libs/kit/RowList';
import { ScreenTitle } from '../libs/kit/ScreenTitle';
import { buildPath } from '../libs/routing/buildPath';

// A missing page offers a way on, not a retry that cannot succeed.
export function NotFoundScreen() {
  const strings = useStrings();
  return (
    <>
      <ScreenTitle text={strings.notFound} />
      <RowList label={strings.notFoundWayOn}>
        <LinkRow to={buildPath('home')} title={strings.toHome} />
      </RowList>
    </>
  );
}
