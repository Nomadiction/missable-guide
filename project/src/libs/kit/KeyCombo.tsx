import type { ReactNode } from 'react';

export interface KeyComboProps {
  // How the keys are pressed, such as "hold", shown before them.
  mode?: string;
  children: ReactNode;
}

// Key caps in a row that wraps on a narrow screen.
export function KeyCombo({ mode, children }: KeyComboProps) {
  return (
    <span className="kit-key-combo">
      {mode && (
        <span className="kit-key-combo-mode" aria-hidden="true">
          {mode}
        </span>
      )}
      {children}
    </span>
  );
}
