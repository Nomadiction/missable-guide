import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { StepPager } from './StepPager';

const WIDTH = 400;
const onSwipe = vi.fn();

const buildPager = (stepIndex: number) => (
  <StepPager
    steps={['one', 'two', 'three'].map((id) => ({
      id,
      title: id,
      eyebrow: `Step ${id}`,
      question: <button>{id}</button>,
    }))}
    stepIndex={stepIndex}
    onSwipe={onSwipe}
    actions={null}
    status={null}
    onSubmit={vi.fn()}
  />
);

function getTrack(): HTMLElement {
  const track = document.querySelector<HTMLElement>('.kit-pager-track');
  if (!track) {
    throw new Error('The pager has no row of steps.');
  }
  return track;
}

function scrollRow(to: number): void {
  const track = getTrack();
  track.scrollLeft = to * WIDTH;
  fireEvent.scroll(track);
}

function waitForRowToStand(): void {
  act(() => vi.advanceTimersByTime(200));
}

describe('steps a finger turns', () => {
  beforeEach(() => {
    onSwipe.mockClear();
    vi.useFakeTimers();
    // jsdom lays nothing out, so the row gets its width here.
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(WIDTH);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('opens the step the finger leaves the row on, once the row stands on it', () => {
    render(buildPager(0));
    scrollRow(0.7);
    waitForRowToStand();
    expect(onSwipe).not.toHaveBeenCalled();
    scrollRow(1);
    act(() => vi.advanceTimersByTime(40));
    expect(onSwipe).not.toHaveBeenCalled();
    waitForRowToStand();
    expect(onSwipe).toHaveBeenCalledWith(1);
  });

  it('is not turned back by a tap on an answer while a button still slides the row', () => {
    const { rerender } = render(buildPager(0));
    rerender(buildPager(1));
    scrollRow(0.3);
    fireEvent.pointerDown(getTrack());
    scrollRow(0.4);
    scrollRow(1);
    waitForRowToStand();
    expect(onSwipe).not.toHaveBeenCalled();
  });

  it('opens none of the steps the row passes on its way from a button', () => {
    const { rerender } = render(buildPager(0));
    rerender(buildPager(2));
    expect(getTrack().scrollLeft).toBe(2 * WIDTH);
    // A slow phone may leave the row on a step it passes for a moment.
    scrollRow(1);
    waitForRowToStand();
    scrollRow(2);
    waitForRowToStand();
    expect(onSwipe).not.toHaveBeenCalled();
    // The row has arrived, so the next move is the player's own.
    rerender(buildPager(2));
    scrollRow(1);
    waitForRowToStand();
    expect(onSwipe).toHaveBeenCalledWith(1);
  });

  it('gives the row to the finger that takes it on the way', () => {
    const { rerender } = render(buildPager(0));
    rerender(buildPager(2));
    scrollRow(1.2);
    fireEvent.pointerDown(getTrack());
    scrollRow(1);
    waitForRowToStand();
    expect(onSwipe).toHaveBeenCalledWith(1);
  });

  it('keeps the steps beside the open one away from the keyboard', () => {
    render(buildPager(1));
    expect(screen.getByText('one', { selector: 'button' }).closest('[inert]')).not.toBeNull();
    expect(screen.getByText('two', { selector: 'button' }).closest('[inert]')).toBeNull();
  });
});
