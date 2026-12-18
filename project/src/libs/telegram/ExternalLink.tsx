import type { ReactNode } from 'react';

import { useStrings } from '../i18n/useStrings';
import { VisuallyHidden } from '../kit/VisuallyHidden';
import { openOutside } from './openOutside';

// A link to another site. It leaves the guide, so a screen reader hears that before the tap, and the other site
// learns nothing about where the player came from.
export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  const strings = useStrings();
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={(event) => {
        if (openOutside(href)) {
          event.preventDefault();
        }
      }}
    >
      {children} <VisuallyHidden>{strings.opensOutside}</VisuallyHidden>
    </a>
  );
}
