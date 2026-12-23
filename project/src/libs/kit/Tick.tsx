export interface TickProps {
  // Stands in the ring until the thing is done, such as the number of a step.
  number?: number;
}

// The round tick inside a toggle button. The button's aria-pressed fills it, so the mark and its meaning never differ.
export function Tick({ number }: TickProps) {
  return (
    <span className="kit-tick" aria-hidden="true">
      {number}
      <svg className="kit-tick-check" viewBox="0 0 24 24" focusable="false">
        <path d="M7 12.4l3.4 3.4L17 9" pathLength={1} />
      </svg>
    </span>
  );
}
