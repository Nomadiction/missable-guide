import { useId, useState, type ReactNode } from 'react';

import { Icon } from './Icon';

export interface DisclosureProps {
  label: string;
  children: ReactNode;
}

// The panel mounts only when opened, so whatever it loads is requested on the first opening.
export function Disclosure({ label, children }: DisclosureProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <div>
      <button
        className="kit-disclosure-button"
        type="button"
        aria-expanded={open}
        // Pointing at a panel that is not mounted would name an element that does not exist.
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen(!open)}
      >
        {label}
        <Icon name="chevron" />
      </button>
      {open && (
        <div className="kit-disclosure-panel" id={panelId}>
          {children}
        </div>
      )}
    </div>
  );
}
