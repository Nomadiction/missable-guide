import { Link } from 'react-router';

export interface PagerLink {
  to: string;
  text: string;
}

export interface PagerLinksProps {
  label: string;
  previous?: PagerLink | undefined;
  next?: PagerLink | undefined;
}

// Links to the neighbours of a screen in a sequence, the previous on the left and the next on the right.
export function PagerLinks({ label, previous, next }: PagerLinksProps) {
  return (
    <nav className="kit-pager" aria-label={label}>
      {previous && (
        <Link to={previous.to}>
          {/* The arrow only points; a screen reader would read it as "left arrow" before the name. */}
          <span aria-hidden="true">← </span>
          {previous.text}
        </Link>
      )}
      {next && (
        <Link className="kit-pager-next" to={next.to}>
          {next.text}
          <span aria-hidden="true"> →</span>
        </Link>
      )}
    </nav>
  );
}
