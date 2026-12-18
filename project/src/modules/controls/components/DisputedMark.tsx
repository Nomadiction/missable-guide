import { useStrings } from '../../../libs/i18n/useStrings';
import { Badge } from '../../../libs/kit/Badge';
import { BadgeList } from '../../../libs/kit/BadgeList';

// The same "disputed" mark as on a fact card, so a record the sources disagree on looks the same on every screen.
export function DisputedMark() {
  const strings = useStrings();
  return (
    <BadgeList label={strings.recordTags}>
      <Badge text={strings.disputed} tone="danger" />
    </BadgeList>
  );
}
