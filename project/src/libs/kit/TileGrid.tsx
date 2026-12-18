import type { ReactNode } from 'react';

export interface TileGridProps {
  label: string;
  children: ReactNode;
}

// Two columns of LinkTile on a phone, more on a wider screen.
export function TileGrid({ label, children }: TileGridProps) {
  return (
    <ul className="kit-tile-grid" aria-label={label}>
      {children}
    </ul>
  );
}
