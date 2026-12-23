import type { GuideStep } from '../../../libs/bundle/bundleTypes';

// Step 1 is the lowest bit, as check_mark_storage in scripts/id_stability.py counts. Step numbers end at 30, so a mask
// stays a positive number.
function toBit(stepNumber: number): number {
  return 1 << (stepNumber - 1);
}

export function hasStep(mask: number, stepNumber: number): boolean {
  return (mask & toBit(stepNumber)) !== 0;
}

export function changeStep(mask: number, stepNumber: number, done: boolean): number {
  return done ? mask | toBit(stepNumber) : mask & ~toBit(stepNumber);
}

// The mask of a guide with every step done.
export function buildFullMask(steps: readonly GuideStep[]): number {
  return steps.reduce((mask, step) => changeStep(mask, step.n, true), 0);
}
