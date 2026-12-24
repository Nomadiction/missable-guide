import type { ReactNode } from 'react';

import type { IconName } from './constants/icons';
import { Icon } from './Icon';

export interface EmptyStateProps {
  icon: IconName;
  title: string;
  // How the place gets filled.
  hint: string;
  // Where the player finds what fills it.
  action: ReactNode;
}

// Stands in the middle of a screen with nothing on it yet and says what will be here and how.
export function EmptyState({ icon, title, hint, action }: EmptyStateProps) {
  return (
    <div className="kit-empty-state">
      <Icon name={icon} />
      <p className="kit-empty-state-title">{title}</p>
      <p>{hint}</p>
      {action}
    </div>
  );
}
