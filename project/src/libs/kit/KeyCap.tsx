import type { ReactNode } from 'react';

export interface KeyCapProps {
  // A round cap holds a drawn symbol, a square one holds a short label such as "L2".
  shape: 'round' | 'square';
  children: ReactNode;
}

// One controller button as a cap. Decorative: the caller names the input in words for a screen reader.
export function KeyCap({ shape, children }: KeyCapProps) {
  return (
    <span className="kit-keycap" data-shape={shape} aria-hidden="true">
      {children}
    </span>
  );
}
