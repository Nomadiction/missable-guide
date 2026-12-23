import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { Icon } from './Icon';

export interface MoreLinkProps {
  to: string;
  children: ReactNode;
}

// Leads from a block to the screen that tells more.
export function MoreLink({ to, children }: MoreLinkProps) {
  return (
    <Link className="kit-more-link" to={to}>
      {children}
      <Icon name="chevron" />
    </Link>
  );
}
