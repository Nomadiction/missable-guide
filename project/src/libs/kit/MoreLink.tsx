import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { Icon } from './Icon';
import { VisuallyHidden } from './VisuallyHidden';

export interface MoreLinkProps {
  to: string;
  children: ReactNode;
  // Words only a screen reader hears, for links whose visible words repeat down a list.
  hiddenContext?: string;
}

// Leads from a block to the screen that tells more.
export function MoreLink({ to, children, hiddenContext }: MoreLinkProps) {
  return (
    <Link className="kit-more-link" to={to}>
      {children}
      {hiddenContext && ' '}
      {hiddenContext && <VisuallyHidden>{hiddenContext}</VisuallyHidden>}
      <Icon name="chevron" />
    </Link>
  );
}
