import type { GuideStep } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { TickRow } from '../../../libs/kit/TickRow';
import type { GuideMarks } from '../hooks/useGuideMarks';

export interface GuideStepsProps {
  label: string;
  steps: GuideStep[];
  // Null while the ticks are not read: the steps are then only read.
  marks: GuideMarks | null;
}

// The first step not ticked stands out. Steps are counted by place, since the number one is stored under may skip.
export function GuideSteps({ label, steps, marks }: GuideStepsProps) {
  const strings = useStrings();
  const current = marks && steps.find((step) => !marks.doneSteps.has(step.n));
  return (
    <ol className="guide-steps" aria-label={label}>
      {steps.map((step, index) => (
        <li key={step.n}>
          <TickRow
            number={index + 1}
            text={step.text}
            done={marks?.doneSteps.has(step.n) ?? false}
            isCurrent={step === current}
            {...(step === current ? { hint: strings.guideTapStep } : {})}
            onChange={marks ? (done) => marks.markStep(step.n, done) : undefined}
          />
        </li>
      ))}
    </ol>
  );
}
