import { type FormEvent, type ReactNode, useRef } from 'react';

import { ScreenHero } from './ScreenHero';
import { StepBars } from './StepBars';
import { useStepPager } from './useStepPager';

export interface PagerStep {
  id: string;
  // A ScreenTitle on the open step, a ScreenHeroText on the others, since a screen has one heading.
  title: ReactNode;
  imageUrl?: string | undefined;
  // A line over the title that says which step it is.
  eyebrow: string;
  question: ReactNode;
}

export interface StepPagerProps {
  steps: PagerStep[];
  stepIndex: number;
  // A finger moved to another step.
  onSwipe: (stepIndex: number) => void;
  // The buttons that lead on and back, at the foot of the screen under the thumb, and what stands right over them.
  actions: ReactNode;
  status: ReactNode;
  onSubmit: (event: FormEvent) => void;
}

// Questions side by side, one a screen, as a row a finger turns. All of them are laid out at once, so every frame is as
// tall as the longest question leaves it and the buttons keep their place from step to step.
export function StepPager({ steps, stepIndex, onSwipe, actions, status, onSubmit }: StepPagerProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pager = useStepPager(trackRef, stepIndex, onSwipe);
  return (
    <form className="kit-pager" onSubmit={onSubmit}>
      <div className="kit-pager-track" ref={trackRef} {...pager}>
        {steps.map((step, index) => (
          // The steps beside the open one are only drawn: neither the keyboard nor a screen reader finds them.
          <div key={step.id} className="kit-pager-step" inert={index !== stepIndex}>
            <ScreenHero imageUrl={step.imageUrl} eyebrow={step.eyebrow}>
              {step.title}
            </ScreenHero>
            <div className="kit-pager-question">{step.question}</div>
          </div>
        ))}
      </div>
      <StepBars count={steps.length} done={stepIndex + 1} />
      <div className="kit-pager-foot">
        {status}
        <div className="kit-step-actions">{actions}</div>
      </div>
    </form>
  );
}
