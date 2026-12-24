import type { FormEvent, ReactNode, Ref } from 'react';

export interface StepPanelProps {
  children: ReactNode;
  // The buttons that lead on and back, at the foot of the screen under the thumb.
  actions: ReactNode;
  onSubmit: (event: FormEvent) => void;
  // The part that changes from step to step, for a screen that slides it in.
  ref?: Ref<HTMLDivElement>;
}

export function StepPanel({ children, actions, onSubmit, ref }: StepPanelProps) {
  return (
    <form className="kit-step-panel" onSubmit={onSubmit}>
      <div ref={ref}>{children}</div>
      <div className="kit-step-actions">{actions}</div>
    </form>
  );
}
