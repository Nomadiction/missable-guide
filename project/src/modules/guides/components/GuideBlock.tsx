import { type ReactNode, useId } from 'react';

import { Card } from '../../../libs/kit/Card';
import { GuideBlockHead, type GuideBlockHeadProps } from './GuideBlockHead';

export interface GuideBlockProps extends Pick<GuideBlockHeadProps, 'icon' | 'title' | 'tone'> {
  children: ReactNode;
}

// One question a guide answers beside the steps: where, by when, what if not.
export function GuideBlock({ icon, title, tone = 'plain', children }: GuideBlockProps) {
  const titleId = useId();
  return (
    <Card tone={tone} labelledBy={titleId}>
      <GuideBlockHead icon={icon} title={title} titleId={titleId} tone={tone} />
      {children}
    </Card>
  );
}
