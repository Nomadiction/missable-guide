import type { ReactNode } from 'react';

export interface HintTextProps {
  children: ReactNode;
}

export function HintText({ children }: HintTextProps) {
  return <p className="kit-text-hint">{children}</p>;
}
