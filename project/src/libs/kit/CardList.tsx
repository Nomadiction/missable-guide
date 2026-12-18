import { Children, type ReactNode } from 'react';

// Cards read as one list, so a screen reader announces how many there are.
export function CardList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul className="kit-card-list" aria-label={label}>
      {Children.map(children, (child) => (
        <li>{child}</li>
      ))}
    </ul>
  );
}
