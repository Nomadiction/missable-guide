import type { CSSProperties } from 'react';
import { Link } from 'react-router';

export interface SegmentLink {
  to: string;
  // What the segment shows, such as "2".
  text: string;
  // Its full name for a screen reader, such as "Chapter 2".
  name: string;
}

export interface SegmentLinksProps {
  label: string;
  links: SegmentLink[];
  // Which link is the screen that is open.
  currentIndex: number;
}

// Screens of one kind side by side on one track, with a plate that slides to the open one.
export function SegmentLinks({ label, links, currentIndex }: SegmentLinksProps) {
  const track = { '--segment-count': links.length, '--segment-index': currentIndex } as CSSProperties;
  return (
    <nav className="kit-segments" aria-label={label} style={track}>
      {currentIndex >= 0 && <span className="kit-segments-thumb" aria-hidden="true" />}
      {links.map((link, index) => (
        <Link
          key={link.to}
          to={link.to}
          aria-label={link.name}
          aria-current={index === currentIndex ? 'page' : undefined}
        >
          {link.text}
        </Link>
      ))}
    </nav>
  );
}
