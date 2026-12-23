import type { Guide } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Badge } from '../../../libs/kit/Badge';
import { BadgeList } from '../../../libs/kit/BadgeList';

export interface GuideBadgesProps {
  guide: Guide;
  dueTitle?: string | undefined;
}

// What to know before reading: by when, what for, and whether the sources agree.
export function GuideBadges({ guide, dueTitle }: GuideBadgesProps) {
  const strings = useStrings();
  if (!dueTitle && !guide.reward && !guide.disputed) {
    return null;
  }
  return (
    <BadgeList label={strings.recordTags}>
      {dueTitle && <Badge text={strings.guideDue(dueTitle)} tone="warning" />}
      {guide.reward && <Badge text={guide.reward.text} tone="accent" />}
      {guide.disputed && <Badge text={strings.disputed} tone="danger" />}
    </BadgeList>
  );
}
