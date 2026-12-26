import { describe, expect, it } from 'vitest';

import { buildOrderFreeText } from './buildOrderFreeText';

describe('buildOrderFreeText', () => {
  it.each([
    ['ids', ['b', 'a'], ['a', 'b']],
    ['numbers by id', { b: 1, a: 3 }, { a: 3, b: 1 }],
    ['lists inside a record', { missions: [], facts: ['b', 'a'] }, { facts: ['a', 'b'], missions: [] }],
  ])('gives one text for the same %s in another order', (_, one, other) => {
    expect(buildOrderFreeText(one)).toBe(buildOrderFreeText(other));
  });

  it.each([
    ['an id more', ['a'], ['a', 'b']],
    ['another number', { a: 1 }, { a: 3 }],
    ['a number under another id', { a: 1, b: 2 }, { a: 2, b: 1 }],
  ])('tells records with %s apart', (_, one, other) => {
    expect(buildOrderFreeText(one)).not.toBe(buildOrderFreeText(other));
  });
});
