import type { ReactNode } from 'react';

// A block with a coloured edge, for a list the player must not overlook, such as what is lost for good.
export function AccentBlock({ children }: { children: ReactNode }) {
  return <div className="kit-accent-block">{children}</div>;
}
