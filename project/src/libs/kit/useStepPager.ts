import { type RefObject, useEffect, useRef } from 'react';

// Part of a step the row may still be away from it and count as there, since a scroll may end on half a pixel.
const ARRIVED_WITHIN = 0.02;
// How long the row has to stand before its step counts. WebKit on many phones has no scrollend event to say it.
const SETTLED_AFTER_MS = 80;

// Ties a row of screen-wide steps to the open one: a button scrolls the row to its step, and a finger that leaves the
// row on another step opens it.
export function useStepPager(
  trackRef: RefObject<HTMLElement | null>,
  stepIndex: number,
  onSwipe: (to: number) => void,
) {
  // The step the row is on its way to by itself. The steps it passes are not where the player stopped.
  const targetRef = useRef<number | null>(null);
  // Whether the open step was reached by the finger, which has already moved the row there.
  const isSwipedRef = useRef(false);
  const settleTimerRef = useRef<number>(undefined);

  useEffect(() => () => window.clearTimeout(settleTimerRef.current), []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || isSwipedRef.current) {
      isSwipedRef.current = false;
      return;
    }
    // Scrolled by the styles, so a player who asked for less motion sees the step at once.
    const left = stepIndex * track.clientWidth;
    targetRef.current = Math.round(track.scrollLeft) === left ? null : stepIndex;
    track.scrollLeft = left;
  }, [trackRef, stepIndex]);

  const openSettledStep = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) {
      return;
    }
    const position = track.scrollLeft / track.clientWidth;
    const nearest = Math.round(position);
    // Between two steps the finger still holds the row.
    if (Math.abs(position - nearest) > ARRIVED_WITHIN || (targetRef.current ?? nearest) !== nearest) {
      return;
    }
    targetRef.current = null;
    if (nearest !== stepIndex) {
      isSwipedRef.current = true;
      onSwipe(nearest);
    }
  };

  return {
    // Only a row that stands opens a step: a tap on an answer while the row slides must not turn it back.
    onScroll: () => {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = window.setTimeout(openSettledStep, SETTLED_AFTER_MS);
    },
    // The finger takes the row over from a button.
    onPointerDown: () => {
      targetRef.current = null;
    },
  };
}
