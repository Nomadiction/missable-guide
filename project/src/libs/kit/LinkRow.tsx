import type { ReactNode } from 'react';
import { Link } from 'react-router';

import type { TileIconName } from './constants/icons';
import { Icon } from './Icon';
import { IconTile } from './IconTile';
import { ProgressBar } from './ProgressBar';
import { VisuallyHidden } from './VisuallyHidden';

export interface LinkRowProps {
  to: string;
  title: string;
  meta?: string;
  // A second line under the title, for words too long to stand beside it.
  subtitle?: string;
  // How far what it leads to has got, from 0 to 1: a bar under the row. The meta says it in words.
  share?: number;
  // Words only a screen reader hears, for rows whose visible words repeat down a list (the topic of every trophy).
  hiddenContext?: string;
  // The plate of a section, for rows that lead to a part of the guide rather than to one record.
  icon?: TileIconName;
  // A control of the row, beside the link so that pressing it opens nothing.
  action?: ReactNode;
}

// A row of a RowList that opens another screen.
export function LinkRow({ to, title, meta, subtitle, share, hiddenContext, icon, action }: LinkRowProps) {
  return (
    <li>
      <Link className="kit-link-row" to={to}>
        {icon && <IconTile name={icon} />}
        <span className="kit-link-row-title">
          {title}
          {subtitle && ' '}
          {subtitle && <span className="kit-link-row-subtitle">{subtitle}</span>}
        </span>
        {/* The space keeps the title and the count apart in the link's accessible name. */}
        {meta && ' '}
        {meta && <span className="kit-link-row-meta">{meta}</span>}
        {hiddenContext && <VisuallyHidden> {hiddenContext}</VisuallyHidden>}
        <span className="kit-link-row-chevron">
          <Icon name="chevron" />
        </span>
        {share !== undefined && <ProgressBar share={share} />}
      </Link>
      {action}
    </li>
  );
}
