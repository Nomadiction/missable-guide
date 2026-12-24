export interface StepBarsProps {
  count: number;
  // Steps reached so far, the open one included.
  done: number;
}

// Bars over the top of a frame, one per step, as over a Telegram story. The step is said in words beside them.
export function StepBars({ count, done }: StepBarsProps) {
  return (
    <div className="kit-step-bars" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <span key={index} data-done={index < done ? '' : undefined} />
      ))}
    </div>
  );
}
