import { describe, expect, it } from 'vitest';

import { cutWordEnding } from './cutWordEnding';

describe('cutWordEnding', () => {
  it('leaves a place name that is not declined, so it never meets the noun it resembles', () => {
    expect(cutWordEnding('моро')).not.toBe(cutWordEnding('море'));
    expect(cutWordEnding('ленто')).not.toBe(cutWordEnding('ленту'));
  });

  it.each([
    ['машина', 'машинами'],
    ['медитация', 'медитацией'],
    ['миссия', 'миссию'],
    ['трофей', 'трофеи'],
    ['трофей', 'трофеев'],
    ['копия', 'копии'],
    ['армия', 'армией'],
    ['garage', 'garages'],
    ['trophy', 'trophies'],
    ['box', 'boxes'],
  ])('brings the forms of "%s" to one start', (word, form) => {
    expect(cutWordEnding(form)).toBe(cutWordEnding(word));
  });

  it.each([
    ['копия', 'копы'],
    ['party', 'part'],
  ])('keeps "%s" and "%s" apart', (word, other) => {
    expect(cutWordEnding(word)).not.toBe(cutWordEnding(other));
  });

  it('keeps at least three letters, so short words do not all become one', () => {
    expect(cutWordEnding('дома')).toBe('дом');
    expect(cutWordEnding('дом')).toBe('дом');
    expect(cutWordEnding('яма')).toBe('яма');
  });
});
