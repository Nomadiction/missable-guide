import type { Guide } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Badge } from '../../../libs/kit/Badge';
import { BadgeList } from '../../../libs/kit/BadgeList';
import type { GuideDeadline } from '../helpers/findDeadline';

export interface GuideBadgesProps {
  guide: Guide;
  deadline?: GuideDeadline | undefined;
}

// What to know before reading: by when, what for, and whether the sources agree.
export function GuideBadges({ guide, deadline }: GuideBadgesProps) {
  const strings = useStrings();
  if (!deadline && !guide.reward && !guide.disputed) {
    return null;
  }
  return (
    <BadgeList label={strings.recordTags}>
      {deadline && <Badge text={strings.guideDeadline[deadline.kind](deadline.mission.title)} tone="warning" />}
      {guide.reward && <Badge text={guide.reward.text} tone="accent" />}
      {guide.disputed && <Badge text={strings.disputed} tone="danger" />}
    </BadgeList>
  );
}
