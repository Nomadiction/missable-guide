import { useEffect, useRef, useState, type ReactNode } from 'react';

import { Button } from './Button';
import { Notice } from './Notice';
import { VisuallyHidden } from './VisuallyHidden';

export interface RevealNoticeProps {
  // What stays closed, said in place of it.
  text: string;
  buttonLabel: string;
  // Position among the closed items of the list, so every button has its own name for a screen reader.
  number: number;
  children: ReactNode;
}

// Closed content behind a warning that opens by a tap on this one item only.
export function RevealNotice({ text, buttonLabel, number, children }: RevealNoticeProps) {
  const [revealed, setRevealed] = useState(false);
  const revealedRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The pressed button is gone, so focus moves to what it opened instead of falling to the page.
    if (revealed) {
      revealedRef.current?.focus();
    }
  }, [revealed]);
  if (revealed) {
    return (
      <div ref={revealedRef} tabIndex={-1}>
        {children}
      </div>
    );
  }
  return (
    <Notice tone="warning">
      <p>{text}</p>
      <Button variant="secondary" onClick={() => setRevealed(true)}>
        {buttonLabel} <VisuallyHidden>{number}</VisuallyHidden>
      </Button>
    </Notice>
  );
}
