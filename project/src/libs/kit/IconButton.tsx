import type { IconName } from './constants/icons';
import { Icon } from './Icon';
import { VisuallyHidden } from './VisuallyHidden';

export interface IconButtonProps {
  label: string;
  icon: IconName;
  // Set for a button that opens a panel: whether it is open, and the id of the panel while it is on the screen.
  expanded?: boolean;
  controls?: string | undefined;
  // A dot on the corner, for a panel whose settings are not the usual ones. The label has to say so as well.
  hasDot?: boolean;
  onClick: () => void;
}

// A round button of one icon, for a place too narrow for words, such as over the map.
export function IconButton({ label, icon, expanded, controls, hasDot = false, onClick }: IconButtonProps) {
  return (
    <button
      className="kit-icon-button"
      type="button"
      data-dot={hasDot ? '' : undefined}
      aria-expanded={expanded}
      aria-controls={controls}
      onClick={onClick}
    >
      <Icon name={icon} />
      <VisuallyHidden>{label}</VisuallyHidden>
    </button>
  );
}
