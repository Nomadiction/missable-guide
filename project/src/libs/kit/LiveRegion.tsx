import type { ReactNode } from 'react';

export interface LiveRegionProps {
  children: ReactNode;
  // For news the player already sees elsewhere, such as on the button they pressed.
  isOnlyHeard?: boolean;
}

// Mounted before its message arrives, since screen readers announce only a change inside a region already there.
export function LiveRegion({ children, isOnlyHeard = false }: LiveRegionProps) {
  return (
    <p className={isOnlyHeard ? 'kit-visually-hidden' : 'kit-live-region'} role="status">
      {children}
    </p>
  );
}
