import type { ReactNode } from 'react';

export interface ToggleRowProps {
  // Says what the toggles do together, for a screen reader: the words on the chips are enough to see it.
  label: string;
  // CheckboxField each.
  children: ReactNode;
}

// On and off filters as chips in one row, so they take no more room than the layers beside them.
export function ToggleRow({ label, children }: ToggleRowProps) {
  return (
    <div className="kit-toggle-row" role="group" aria-label={label}>
      {children}
    </div>
  );
}
