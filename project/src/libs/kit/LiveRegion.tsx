import type { ReactNode } from 'react';

// Mounted before its message arrives, since screen readers announce only a change inside a region already there.
export function LiveRegion({ children }: { children: ReactNode }) {
  return (
    <p className="kit-live-region" role="status">
      {children}
    </p>
  );
}
