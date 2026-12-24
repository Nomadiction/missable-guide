import type { CSSProperties } from 'react';

export interface ProgressBarProps {
  // From 0 to 1.
  share: number;
}

// A share as a bar. The words beside it say the same, so it is hidden from a screen reader.
export function ProgressBar({ share }: ProgressBarProps) {
  return (
    <div className="kit-progress-bar" data-done={share >= 1 ? '' : undefined} aria-hidden="true">
      <div className="kit-progress-bar-fill" style={{ '--share': share } as CSSProperties} />
    </div>
  );
}
