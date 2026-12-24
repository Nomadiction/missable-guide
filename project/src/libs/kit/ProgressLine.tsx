import type { ReactNode } from 'react';

import { ProgressBar } from './ProgressBar';

export interface ProgressLineProps {
  title: ReactNode;
  // The progress in words, such as "7 of 100". The bar only repeats it, so it is hidden from a screen reader.
  value: string;
  // From 0 to 1.
  share: number;
}

// A name, how far it has got, and a bar under both. It goes inside a TextRow.
export function ProgressLine({ title, value, share }: ProgressLineProps) {
  return (
    <div className="kit-progress-line">
      <div className="kit-progress-line-title">{title}</div>
      <div className="kit-progress-line-value">{value}</div>
      <ProgressBar share={share} />
    </div>
  );
}
