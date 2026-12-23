import type { GuideStep } from '../../../libs/bundle/bundleTypes';
import { TickRow } from '../../../libs/kit/TickRow';
import type { GuideMarks } from '../hooks/useGuideMarks';

export interface GuideStepsProps {
  label: string;
  steps: GuideStep[];
  // Null while the ticks are not read: the steps are then only read.
  marks: GuideMarks | null;
}

// The steps in order, counted by their place in the list, since the number a step is stored under may skip.
export function GuideSteps({ label, steps, marks }: GuideStepsProps) {
  return (
    <ol className="guide-steps" aria-label={label}>
      {steps.map((step, index) => (
        <li key={step.n}>
          <TickRow
            number={index + 1}
            text={step.text}
            done={marks?.doneSteps.has(step.n) ?? false}
            onChange={marks ? (done) => marks.markStep(step.n, done) : undefined}
          />
        </li>
      ))}
    </ol>
  );
}
