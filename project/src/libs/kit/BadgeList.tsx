import type { ReactNode } from 'react';

export interface BadgeListProps {
  label: string;
  children: ReactNode;
}

export function BadgeList({ label, children }: BadgeListProps) {
  return (
    <ul className="kit-badge-list" aria-label={label}>
      {children}
    </ul>
  );
}
