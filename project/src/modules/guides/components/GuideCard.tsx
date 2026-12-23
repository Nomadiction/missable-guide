import { useId } from 'react';

import { useBookmarkToggle } from '../../../libs/bookmarks/useBookmarkToggle';
import type { Guide } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { DoneToggle } from '../../../libs/kit/DoneToggle';
import { IconToggle } from '../../../libs/kit/IconToggle';
import { LinkCard } from '../../../libs/kit/LinkCard';
import { LiveRegion } from '../../../libs/kit/LiveRegion';
import { GUIDE_MARK_RECORDS } from '../../../libs/progress/constants/guideMarkRecords';
import { buildPath } from '../../../libs/routing/buildPath';
import { useGuideMarks } from '../hooks/useGuideMarks';
import { GuideBadges } from './GuideBadges';

export interface GuideCardProps {
  guide: Guide;
  // The name of the mission that ends the chance, when the player may read it.
  dueTitle?: string | undefined;
}

// One thing to do, short: what, by when, why, and how far the player has got.
export function GuideCard({ guide, dueTitle }: GuideCardProps) {
  const strings = useStrings();
  const titleId = useId();
  const marks = useGuideMarks(guide);
  const bookmark = useBookmarkToggle(GUIDE_MARK_RECORDS[guide.mark.kind], guide.mark.id);
  const doneCount = marks?.doneSteps.size ?? 0;
  return (
    <>
      <LinkCard
        title={guide.title}
        titleId={titleId}
        to={buildPath('guide', { guideId: guide.id })}
        badges={<GuideBadges guide={guide} dueTitle={dueTitle} />}
        text={guide.why?.text}
        meta={
          doneCount > 0
            ? strings.guideStepsDone(doneCount, guide.steps.length)
            : strings.guideStepCount(guide.steps.length)
        }
        muted={marks?.done}
        tick={
          marks && (
            <DoneToggle
              label={strings.done}
              done={marks.done}
              describedBy={titleId}
              look="worded"
              onChange={marks.markGuide}
            />
          )
        }
        action={
          bookmark && (
            <IconToggle
              label={strings.bookmarkToggle}
              icon="bookmark"
              pressed={bookmark.pressed}
              describedBy={titleId}
              onClick={bookmark.toggle}
            />
          )
        }
      />
      <LiveRegion>{bookmark?.isFull ? strings.bookmarksFull : ''}</LiveRegion>
    </>
  );
}
