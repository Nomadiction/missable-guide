import { ICON_PATHS, type IconName } from './constants/icons';

export interface IconProps {
  name: IconName;
  // A filled shape marks the on state of a toggle, such as a kept bookmark.
  filled?: boolean;
}

// Always decorative: the words beside it, seen or hidden, name the control.
export function Icon({ name, filled = false }: IconProps) {
  return (
    <svg className="kit-icon" data-filled={filled} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}
