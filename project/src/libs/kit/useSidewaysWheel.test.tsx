import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { expect, it } from 'vitest';

import { useSidewaysWheel } from './useSidewaysWheel';

function Row() {
  const ref = useRef<HTMLDivElement>(null);
  useSidewaysWheel(ref);
  return <div ref={ref} data-testid="row" />;
}

function turnWheel(row: HTMLElement, deltaY: number): boolean {
  const event = createEvent.wheel(row, { deltaY });
  fireEvent(row, event);
  return event.defaultPrevented;
}

it('moves the row by the wheel and gives the wheel back to the page at the end', () => {
  render(<Row />);
  const row = screen.getByTestId('row');
  // jsdom has no layout, so the row's end is set here.
  let left = 0;
  Object.defineProperty(row, 'scrollLeft', {
    get: () => left,
    set: (value: number) => {
      left = Math.min(Math.max(value, 0), 100);
    },
  });
  expect(turnWheel(row, 80)).toBe(true);
  expect(left).toBe(80);
  expect(turnWheel(row, 80)).toBe(true);
  expect(turnWheel(row, 80)).toBe(false);
});
