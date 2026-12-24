import type { Location } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Button } from '../../../libs/kit/Button';
import { Notice } from '../../../libs/kit/Notice';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';

export interface ClosedPointNoticeProps {
  // The point a link leads to.
  location: Location;
  settings: AppSettings;
  onDismiss: () => void;
}

// Why a friend's link opened a map without its point: the chapter keeps it closed, and its name with it.
export function ClosedPointNotice({ location, settings, onDismiss }: ClosedPointNoticeProps) {
  const strings = useStrings();
  if (classifyFactVisibility(location, settings) === 'shown') {
    return null;
  }
  return (
    <Notice>
      <p>{strings.lockedPoint(location.chapter_min)}</p>
      <Button variant="secondary" onClick={onDismiss}>
        {strings.dismissNotice}
      </Button>
    </Notice>
  );
}
