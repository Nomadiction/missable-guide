import type { ReactNode } from 'react';

import type { IconName } from './constants/icons';
import { Icon } from './Icon';

export interface TextButtonProps {
  children: ReactNode;
  icon?: IconName;
  // The id of the text the button acts on, for a list where every button has the same name.
  describedBy?: string;
  onClick: () => void;
}

// A quiet action inside a card, which looks like the link MoreLink draws but stays on the screen.
export function TextButton({ children, icon, describedBy, onClick }: TextButtonProps) {
  return (
    <button className="kit-text-button" type="button" aria-describedby={describedBy} onClick={onClick}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}
