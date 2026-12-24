import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { Icon } from './Icon';
import { ProgressBar } from './ProgressBar';

export interface LinkCardProps {
  title: string;
  // Named here so that the controls of the card can say which card they belong to.
  titleId: string;
  to: string;
  badges?: ReactNode;
  text?: string | undefined;
  // What waits behind the link, such as the number of steps.
  meta: string;
  // How far the player has got, from 0 to 1. The meta says it in words.
  share?: number;
  // Accent for the one card a screen puts first.
  tone?: 'plain' | 'accent';
  // A done thing steps back behind those still to do.
  muted?: boolean | undefined;
  // Controls at the two ends of the foot. A tap on them does not open the card.
  tick?: ReactNode;
  action?: ReactNode;
}

// A card that opens a screen by a tap anywhere on it, with its own controls in the foot.
export function LinkCard({
  title,
  titleId,
  to,
  badges,
  text,
  meta,
  share = 0,
  tone = 'plain',
  muted,
  tick,
  action,
}: LinkCardProps) {
  return (
    <article
      className="kit-link-card"
      data-muted={muted ? '' : undefined}
      data-tone={tone === 'plain' ? undefined : tone}
    >
      {badges}
      <h3 className="kit-link-card-title" id={titleId}>
        <Link to={to}>{title}</Link>
      </h3>
      {text && <p className="kit-link-card-text">{text}</p>}
      {share > 0 && <ProgressBar share={share} />}
      <div className="kit-link-card-foot">
        {tick}
        <span className="kit-link-card-meta">
          {meta}
          <Icon name="chevron" />
        </span>
        {action}
      </div>
    </article>
  );
}
