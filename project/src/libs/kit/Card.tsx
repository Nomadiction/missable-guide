import type { ReactNode } from 'react';

export interface CardProps {
  children: ReactNode;
  // A control for the whole card, drawn in a column on the right; null keeps the column while the control loads.
  action?: ReactNode;
}

export function Card({ children, action }: CardProps) {
  if (action === undefined) {
    return <article className="kit-card">{children}</article>;
  }
  return (
    <article className="kit-card">
      <div className="kit-card-body">{children}</div>
      <div className="kit-card-action">{action}</div>
    </article>
  );
}
