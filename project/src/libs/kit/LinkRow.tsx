import { Link } from 'react-router';

import { VisuallyHidden } from './VisuallyHidden';

export interface LinkRowProps {
  to: string;
  title: string;
  meta?: string;
  // Words only a screen reader hears, for rows whose visible words repeat down a list (the topic of every trophy).
  hiddenContext?: string;
}

// A row of a RowList that opens another screen.
export function LinkRow({ to, title, meta, hiddenContext }: LinkRowProps) {
  return (
    <li>
      <Link className="kit-link-row" to={to}>
        <span>{title}</span>
        {/* The space keeps the title and the count apart in the link's accessible name. */}
        {meta && ' '}
        {meta && <span className="kit-link-row-meta">{meta}</span>}
        {hiddenContext && <VisuallyHidden> {hiddenContext}</VisuallyHidden>}
      </Link>
    </li>
  );
}
