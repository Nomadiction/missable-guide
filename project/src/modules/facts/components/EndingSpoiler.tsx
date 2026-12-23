import type { ReactNode } from 'react';

import { useStrings } from '../../../libs/i18n/useStrings';
import { RevealNotice } from '../../../libs/kit/RevealNotice';

export interface EndingSpoilerProps {
  // Position among the closed endings of the list, so every button has its own name for a screen reader.
  number: number;
  // The button's words. An ending card says "open the ending", so its button differs from a fact's.
  label?: string;
  children: ReactNode;
}

// An ending stays closed in every spoiler mode and opens by a tap on this one card only.
export function EndingSpoiler({ number, label, children }: EndingSpoilerProps) {
  const strings = useStrings();
  return (
    <RevealNotice text={strings.lockedEnding} buttonLabel={label ?? strings.revealEnding} number={number}>
      {children}
    </RevealNotice>
  );
}
