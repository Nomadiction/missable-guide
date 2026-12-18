import { useId } from 'react';

import { BookmarkToggle } from '../../../libs/bookmarks/BookmarkToggle';
import type { Fact } from '../../../libs/bundle/bundleTypes';
import { BEFORE_STORY } from '../../../libs/bundle/constants/chapters';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Badge } from '../../../libs/kit/Badge';
import { BadgeList } from '../../../libs/kit/BadgeList';
import { Card } from '../../../libs/kit/Card';
import { Disclosure } from '../../../libs/kit/Disclosure';
import { Notice } from '../../../libs/kit/Notice';
import { FactSources } from './FactSources';

export interface FactCardProps {
  fact: Fact;
  patchTitle: string;
  sourcesFile: string;
}

// One card for every fact on every screen, so two facts can always be compared (docs/design/01-screens.md).
export function FactCard({ fact, patchTitle, sourcesFile }: FactCardProps) {
  const strings = useStrings();
  const textId = useId();
  const disputed = fact.status === 'disputed';
  const hasChapterBadge = fact.from_chapter > BEFORE_STORY;
  const hasBadges = hasChapterBadge || fact.missable || disputed;
  return (
    <Card>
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
      <BookmarkToggle kind="facts" id={fact.id} describedBy={textId} />
      <Disclosure label={strings.whereFrom}>
        <FactSources fact={fact} patchTitle={patchTitle} sourcesFile={sourcesFile} />
      </Disclosure>
    </Card>
  );
}
