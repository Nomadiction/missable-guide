import type { ReactNode } from 'react';

export interface CardProps {
  children: ReactNode;
  // A control for the whole card, drawn in the top right corner; null keeps its room while the control loads.
  action?: ReactNode;
  // Danger for what a player loses.
  tone?: 'plain' | 'danger';
  // The id of a heading inside. It makes the card a region a screen reader can jump to.
  labelledBy?: string;
}

export function Card({ children, action, tone = 'plain', labelledBy }: CardProps) {
  const Element = labelledBy ? 'section' : 'article';
  return (
    <Element className="kit-card" data-tone={tone === 'plain' ? undefined : tone} aria-labelledby={labelledBy}>
      {action === undefined ? (
        children
      ) : (
        <>
          <div className="kit-card-body">{children}</div>
          <div className="kit-card-action">{action}</div>
        </>
      )}
    </Element>
  );
}
