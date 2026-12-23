import type { IconName } from './constants/icons';
import { Icon } from './Icon';
import { VisuallyHidden } from './VisuallyHidden';

export interface IconToggleProps {
  label: string;
  icon: IconName;
  // Drawn in place of the icon while pressed. Without it the same icon is filled.
  pressedIcon?: IconName;
  pressed: boolean;
  // The id of the text the toggle acts on, for a screen with several toggles of the same name.
  describedBy?: string;
  onClick: () => void;
}

// An icon alone, so ten toggles down a list do not read as ten calls to action.
export function IconToggle({ label, icon, pressedIcon, pressed, describedBy, onClick }: IconToggleProps) {
  return (
    <button
      className="kit-icon-toggle"
      type="button"
      aria-pressed={pressed}
      aria-describedby={describedBy}
      onClick={onClick}
    >
      {pressed && pressedIcon ? <Icon name={pressedIcon} /> : <Icon name={icon} filled={pressed} />}
      <VisuallyHidden>{label}</VisuallyHidden>
    </button>
  );
}
