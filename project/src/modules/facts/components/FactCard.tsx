import { useId } from 'react';

import { useBookmarkToggle } from '../../../libs/bookmarks/useBookmarkToggle';
import type { Fact } from '../../../libs/bundle/bundleTypes';
import { BEFORE_STORY } from '../../../libs/bundle/constants/chapters';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Badge } from '../../../libs/kit/Badge';
import { BadgeList } from '../../../libs/kit/BadgeList';
import { Card } from '../../../libs/kit/Card';
import { Disclosure } from '../../../libs/kit/Disclosure';
import { IconToggle } from '../../../libs/kit/IconToggle';
import { LiveRegion } from '../../../libs/kit/LiveRegion';
import { MoreLink } from '../../../libs/kit/MoreLink';
import { Notice } from '../../../libs/kit/Notice';
import { DoneMarkToggle } from '../../../libs/progress/DoneMarkToggle';
import { buildPath } from '../../../libs/routing/buildPath';
import { FactSources } from './FactSources';

export interface FactCardProps {
  fact: Fact;
  patchTitle: string;
  sourcesFile: string;
  hasTick?: boolean;
  // The guide that tells how to do what the fact is about.
  guideId?: string | undefined;
}

// One card for every fact on every screen (docs/design/01-screens.md).
export function FactCard({ fact, patchTitle, sourcesFile, hasTick = false, guideId }: FactCardProps) {
  const strings = useStrings();
  const textId = useId();
  const disputed = fact.status === 'disputed';
  const hasChapterBadge = fact.from_chapter > BEFORE_STORY;
  const hasBadges = hasChapterBadge || fact.missable || disputed;
  const bookmark = useBookmarkToggle('facts', fact.id);
  // A disputed fact counts the sources of every variant, since the disclosure lists them all.
  const sourceCount = new Set([...fact.sources, ...fact.variants.flatMap((variant) => variant.sources)]).size;
  return (
    <Card
      action={
        <>
          {hasTick && <DoneMarkToggle kind="facts" id={fact.id} label={strings.done} describedBy={textId} />}
          {bookmark && (
            <IconToggle
              label={strings.bookmarkToggle}
              icon="bookmark"
              pressed={bookmark.pressed}
              describedBy={textId}
              onClick={bookmark.toggle}
            />
          )}
        </>
      }
    >
      {hasBadges && (
        <BadgeList label={strings.factTags}>
          {hasChapterBadge && <Badge text={strings.fromChapter(fact.from_chapter)} />}
          {fact.missable && <Badge text={strings.missable} tone="warning" />}
          {disputed && <Badge text={strings.disputed} tone="danger" />}
        </BadgeList>
      )}
      <p id={textId}>{fact.text}</p>
      {disputed && (
        <Notice tone="warning">
          <p>{strings.disputedIntro(fact.variants.length)}</p>
          {fact.variants.map((variant) => (
            <p key={variant.text}>{variant.text}</p>
          ))}
        </Notice>
      )}
      <LiveRegion>{bookmark?.isFull ? strings.bookmarksFull : ''}</LiveRegion>
      {guideId && <MoreLink to={buildPath('guide', { guideId })}>{strings.guideOpen}</MoreLink>}
      <Disclosure label={strings.sourceCount(sourceCount)}>
        <FactSources fact={fact} patchTitle={patchTitle} sourcesFile={sourcesFile} />
      </Disclosure>
    </Card>
  );
}
