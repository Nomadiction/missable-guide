import type { CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router';

import { useSideSwipe } from './useSideSwipe';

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

// Screens of one kind side by side on one track, with a plate that slides to the open one. A finger turns them too,
// with a sideways move anywhere on the screen.
export function SegmentLinks({ label, links, currentIndex }: SegmentLinksProps) {
  const navigate = useNavigate();
  useSideSwipe(currentIndex >= 0, (to) => {
    const link = links[to === 'next' ? currentIndex + 1 : currentIndex - 1];
    if (link) {
      void navigate(link.to, { state: { side: to === 'next' ? 'right' : 'left' } });
    }
  });
  const track = { '--segment-count': links.length, '--segment-index': currentIndex } as CSSProperties;
  return (
    <nav className="kit-segments" aria-label={label} style={track}>
      {currentIndex >= 0 && <span className="kit-segments-thumb" aria-hidden="true" />}
      {links.map((link, index) => (
        <Link
          key={link.to}
          to={link.to}
          state={{ side: index < currentIndex ? 'left' : 'right' }}
          aria-label={link.name}
          aria-current={index === currentIndex ? 'page' : undefined}
        >
          {link.text}
        </Link>
      ))}
    </nav>
  );
}
