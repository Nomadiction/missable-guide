import { type ReactNode, useId } from 'react';

import { Icon } from './Icon';
import { ProgressRing } from './ProgressRing';

export interface ExpandableCardProps {
  title: string;
  // How far it has got, in words. The ring only repeats it.
  value: string;
  // From 0 to 1.
  share: number;
  isOpen: boolean;
  onToggle: () => void;
  // A control at the end of the closed card, beside the button that opens it.
  action?: ReactNode;
  // What the card holds, on the screen only while it is open.
  children: ReactNode;
}

// One thing with its progress on a line, and everything else about it a tap away.
export function ExpandableCard({ title, value, share, isOpen, onToggle, action, children }: ExpandableCardProps) {
  const titleId = useId();
  const panelId = useId();
  return (
    <section className="kit-expandable" aria-labelledby={titleId}>
      <div className="kit-expandable-head">
        <h3>
          <button type="button" aria-expanded={isOpen} aria-controls={isOpen ? panelId : undefined} onClick={onToggle}>
            <ProgressRing share={share} />
            <span className="kit-expandable-words">
              <span id={titleId}>{title}</span> <span className="kit-expandable-value">{value}</span>
            </span>
            <Icon name="chevron" />
          </button>
        </h3>
        {!isOpen && action}
      </div>
      {isOpen && (
        <div className="kit-expandable-panel" id={panelId}>
          {children}
        </div>
      )}
    </section>
  );
}
