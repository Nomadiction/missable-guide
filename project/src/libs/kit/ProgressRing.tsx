import type { CSSProperties } from 'react';

export interface ProgressRingProps {
  // From 0 to 1.
  share: number;
  size?: 'small' | 'large';
}

// A share as a ring. The words beside it say the same, so it is hidden from a screen reader.
export function ProgressRing({ share, size = 'small' }: ProgressRingProps) {
  const shown = Math.min(1, Math.max(0, share));
  return (
    <svg
      className="kit-ring"
      data-size={size}
      data-empty={shown === 0 ? '' : undefined}
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
    >
      <circle className="kit-ring-track" cx="20" cy="20" r="17" />
      {/* The length is counted as 1, so the styles draw a share of it. */}
      <circle
        className="kit-ring-value"
        cx="20"
        cy="20"
        r="17"
        pathLength={1}
        style={{ '--share': shown } as CSSProperties}
      />
    </svg>
  );
}
