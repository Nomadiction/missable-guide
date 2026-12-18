import type { ReactNode } from 'react';

export interface RowListProps {
  label: string;
  children: ReactNode;
}

export function RowList({ label, children }: RowListProps) {
  return (
    <ul className="kit-row-list" aria-label={label}>
      {children}
    </ul>
  );
}
