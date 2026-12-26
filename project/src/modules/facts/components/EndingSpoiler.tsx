import type { ReactNode } from 'react';

import { useStrings } from '../../../libs/i18n/useStrings';
import { RevealNotice } from '../../../libs/kit/RevealNotice';

export interface EndingSpoilerProps {
  // Position among the closed endings of the list, so every button has its own name for a screen reader.
  number: number;
  // What is closed, when it can be said better than "an ending or a character fate".
  text?: string;
  // The button's words. An ending card says "open the ending", so its button differs from a fact's.
  label?: string;
  children: ReactNode;
}

// An ending stays closed in every spoiler mode and opens by a tap on this one card only.
export function EndingSpoiler({ number, text, label, children }: EndingSpoilerProps) {
  const strings = useStrings();
  return (
    <RevealNotice text={text ?? strings.lockedEnding} buttonLabel={label ?? strings.revealEnding} number={number}>
      {children}
    </RevealNotice>
  );
}
