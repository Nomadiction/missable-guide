import { describe, expect, it } from 'vitest';

import { STRINGS } from './strings';

describe('distance', () => {
  it.each([
    [4, 'тут же', 'same spot'],
    [123, '120 м', '120 m'],
    [994, '990 м', '990 m'],
    // Rounded to tens it would read 1000 m, so it turns into kilometres already here.
    [996, '1,0 км', '1.0 km'],
    [1640, '1,6 км', '1.6 km'],
  ])('tells %d metres in words', (metres, russian, english) => {
    expect(STRINGS.ru.distance(metres)).toBe(russian);
    expect(STRINGS.en.distance(metres)).toBe(english);
  });
});
