import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSideSwipe } from './useSideSwipe';

const onSwipe = vi.fn();

function Page({ isOn = true }: { isOn?: boolean }) {
  useSideSwipe(isOn, onSwipe);
  return (
    <>
      <p>page</p>
      <div data-testid="row" style={{ overflowX: 'auto' }}>
        <span>chip</span>
      </div>
    </>
  );
}

function moveFinger(target: Element, from: [number, number], to: [number, number]): void {
  fireEvent.touchStart(target, { touches: [{ clientX: from[0], clientY: from[1] }] });
  fireEvent.touchEnd(target, { changedTouches: [{ clientX: to[0], clientY: to[1] }] });
}

describe('a sideways move of the finger', () => {
  beforeEach(() => onSwipe.mockClear());

  it('turns to the next screen on a move to the left and to the previous one on a move to the right', () => {
    render(<Page />);
    moveFinger(screen.getByText('page'), [300, 200], [200, 210]);
    expect(onSwipe).toHaveBeenLastCalledWith('next');
    moveFinger(screen.getByText('page'), [200, 200], [300, 190]);
    expect(onSwipe).toHaveBeenLastCalledWith('previous');
  });

  it.each([
    ['a short slip', [300, 200], [260, 200]],
    ['a scroll that drifts aside', [300, 200], [220, 320]],
    ['the way back from the left edge of the phone', [10, 200], [200, 200]],
  ] as const)('leaves %s alone', (_, from, to) => {
    render(<Page />);
    moveFinger(screen.getByText('page'), [...from], [...to]);
    expect(onSwipe).not.toHaveBeenCalled();
  });

  it('leaves two fingers alone, which zoom', () => {
    render(<Page />);
    const page = screen.getByText('page');
    fireEvent.touchStart(page, {
      touches: [
        { clientX: 300, clientY: 200 },
        { clientX: 200, clientY: 200 },
      ],
    });
    fireEvent.touchEnd(page, { changedTouches: [{ clientX: 100, clientY: 200 }] });
    expect(onSwipe).not.toHaveBeenCalled();
  });

  it('leaves a row that scrolls sideways to itself', () => {
    render(<Page />);
    Object.defineProperty(screen.getByTestId('row'), 'scrollWidth', { value: 900 });
    moveFinger(screen.getByText('chip'), [300, 200], [150, 200]);
    expect(onSwipe).not.toHaveBeenCalled();
  });

  it('does nothing while it is off', () => {
    render(<Page isOn={false} />);
    moveFinger(screen.getByText('page'), [300, 200], [150, 200]);
    expect(onSwipe).not.toHaveBeenCalled();
  });
});
