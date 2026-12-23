import type { ReactNode } from 'react';

export interface PlainLinkListProps {
  labelledBy: string;
  // One `<li>` per link.
  children: ReactNode;
}

// Links in small text one under another, such as the sources of a fact.
export function PlainLinkList({ labelledBy, children }: PlainLinkListProps) {
  return (
    <ul className="kit-plain-links" aria-labelledby={labelledBy}>
      {children}
    </ul>
  );
}
