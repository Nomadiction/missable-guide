import { type ReactNode, useId, useRef, useState } from 'react';

import type { IconName } from './constants/icons';
import { IconButton } from './IconButton';
import { useDismiss } from './useDismiss';

export interface PopoverButtonProps {
  icon: IconName;
  // Names the button and what it opens.
  label: string;
  // What the button says instead while its dot is on.
  dotLabel?: string;
  hasDot?: boolean;
  children: ReactNode;
}

// A round button that opens a panel beside itself, for what a player needs now and then and should not cover the
// screen the rest of the time. Escape and a tap anywhere else close it.
export function PopoverButton({ icon, label, dotLabel, hasDot = false, children }: PopoverButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const close = () => {
    // The panel takes a focused control with it, so focus goes back to the button that opened it.
    if (boxRef.current?.contains(document.activeElement)) {
      boxRef.current.querySelector('button')?.focus();
    }
    setIsOpen(false);
  };
  useDismiss(isOpen, boxRef, close);
  return (
    <div ref={boxRef} className="kit-popover">
      <IconButton
        label={hasDot && dotLabel ? dotLabel : label}
        icon={icon}
        expanded={isOpen}
        controls={isOpen ? panelId : undefined}
        hasDot={hasDot}
        onClick={() => setIsOpen(!isOpen)}
      />
      {isOpen && (
        <div className="kit-popover-panel" id={panelId} role="group" aria-label={label}>
          {children}
        </div>
      )}
    </div>
  );
}
