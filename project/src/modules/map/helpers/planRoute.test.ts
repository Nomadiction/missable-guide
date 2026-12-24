import { describe, expect, it } from 'vitest';

import { measureRoute } from './measureRoute';
import { planRoute } from './planRoute';

const SPOTS = [
  { id: 'c', x: 200, y: 0 },
  { id: 'a', x: 0, y: 0 },
  { id: 'd', x: 300, y: 0 },
  { id: 'b', x: 100, y: 0 },
];

describe('planRoute', () => {
  it('walks a line of points from one end to the other', () => {
    const ids = planRoute(SPOTS).map(({ id }) => id);
    expect(['abcd', 'dcba']).toContain(ids.join(''));
  });

  it('visits every point once and is never longer than the order it was given', () => {
    // A fixed scatter, so a failure repeats.
    const scatter = Array.from({ length: 30 }, (_, index) => ({
      id: String(index),
      x: (index * 7919) % 1000,
      y: (index * 104_729) % 1000,
    }));
    const route = planRoute(scatter);
    expect(route.map(({ id }) => id).toSorted()).toEqual(scatter.map(({ id }) => id).toSorted());
    expect(measureRoute(route)).toBeLessThan(measureRoute(scatter) / 2);
  });

  it('untangles a crossed order into the shortest one', () => {
    const corners = [
      { x: 0, y: 0 },
      { x: 10, y: 1 },
      { x: 0, y: 12 },
      { x: 10, y: 13 },
      { x: 5, y: 6 },
    ];
    // Checked against every order there is.
    const orders = (rest: typeof corners): (typeof corners)[] =>
      rest.length < 2
        ? [rest]
        : rest.flatMap((spot) => orders(rest.filter((other) => other !== spot)).map((tail) => [spot, ...tail]));
    const shortest = Math.min(...orders(corners).map(measureRoute));
    expect(measureRoute(planRoute(corners))).toBeCloseTo(shortest, 6);
  });

  it('has nothing to order in an empty or a lone list', () => {
    expect(planRoute([])).toEqual([]);
    expect(planRoute([{ x: 1, y: 2 }])).toEqual([{ x: 1, y: 2 }]);
  });
});
