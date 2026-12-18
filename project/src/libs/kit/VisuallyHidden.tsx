import type { ReactNode } from 'react';

// Text for screen readers only, such as the number that tells apart buttons with the same visible label.
export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className="kit-visually-hidden">{children}</span>;
}
