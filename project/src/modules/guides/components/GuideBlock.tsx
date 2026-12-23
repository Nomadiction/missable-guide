import { type ReactNode, useId } from 'react';

import { Card } from '../../../libs/kit/Card';
import type { IconName } from '../../../libs/kit/constants/icons';
import { Icon } from '../../../libs/kit/Icon';

export interface GuideBlockProps {
  icon: IconName;
  title: string;
  // Stands on the right of the title, such as how many steps are done.
  note?: string | undefined;
  tone?: 'plain' | 'danger';
  children: ReactNode;
}

// One question a guide answers: what to do, where, by when, what if not.
export function GuideBlock({ icon, title, note, tone = 'plain', children }: GuideBlockProps) {
  const titleId = useId();
  return (
    <Card tone={tone} labelledBy={titleId}>
      <div className="guide-block-head" data-tone={tone}>
        <Icon name={icon} />
        <h2 className="guide-block-title" id={titleId}>
          {title}
        </h2>
        {note && <span className="guide-block-note">{note}</span>}
      </div>
      {children}
    </Card>
  );
}
