import type { ReactNode } from 'react';

// Mounted before its message arrives: screen readers announce a change inside a live region, not a region that
// appears already filled.
export function LiveRegion({ children }: { children: ReactNode }) {
  return (
    <p className="kit-live-region" role="status">
      {children}
    </p>
  );
}
