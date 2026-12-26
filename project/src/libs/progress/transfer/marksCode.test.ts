import { afterEach, describe, expect, it, vi } from 'vitest';

import { decodeMarks, encodeMarks } from './marksCode';
import type { SavedMarks } from './savedMarks';

const MARKS: SavedMarks = {
  counts: { flamingos: 7 },
  missions: ['opening'],
  facts: ['ch2-gone'],
  locations: ['pier-card'],
  steps: { 'grab-shotgun': 5 },
};

describe('marks code', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('gives back the marks it was made of, also after a messenger broke the line', async () => {
    const code = await encodeMarks(MARKS);
    expect(code).toMatch(/^GP1\.[\w-]+$/);
    expect(await decodeMarks(code)).toEqual(MARKS);
    expect(await decodeMarks(` ${code.slice(0, 20)}\n${code.slice(20)} `)).toEqual(MARKS);
  });

  it('finds the code in a copied message with words around it on their own lines', async () => {
    const code = await encodeMarks(MARKS);
    expect(await decodeMarks(`Мой прогресс: ${code}`)).toEqual(MARKS);
  });

  it('works without compression, and any engine reads such a code', async () => {
    vi.stubGlobal('CompressionStream', undefined);
    const code = await encodeMarks(MARKS);
    vi.unstubAllGlobals();
    expect(code).toMatch(/^GP0\./);
    expect(await decodeMarks(code)).toEqual(MARKS);
  });

  it('falls back to a plain code and says it cannot unpack where the engine knows no such format', async () => {
    const packed = await encodeMarks(MARKS);
    const refuseFormat = vi.fn(function refuse() {
      throw new TypeError('Unsupported compression format');
    });
    vi.stubGlobal('CompressionStream', refuseFormat);
    vi.stubGlobal('DecompressionStream', refuseFormat);
    expect(await encodeMarks(MARKS)).toMatch(/^GP0\./);
    expect(await decodeMarks(packed)).toBe('cannot-unpack');
  });

  it('refuses a text that is no code, a cut one and one with other data inside', async () => {
    const code = await encodeMarks(MARKS);
    expect(await decodeMarks('привет')).toBe('not-a-code');
    expect(await decodeMarks(code.slice(0, -12))).toBe('not-a-code');
    expect(await decodeMarks(`GP0.${btoa('{"counts":{"a":-1}}')}`)).toBe('not-a-code');
    expect(await decodeMarks(await encodeMarks({ ...MARKS, missions: [1] as never }))).toBe('not-a-code');
  });

  it('refuses a short code that would unpack into far more than the app stores', async () => {
    const bomb = await encodeMarks({ ...MARKS, missions: ['a'.repeat(5_000_000)] });
    expect(bomb.length).toBeLessThan(40_000);
    expect(await decodeMarks(bomb)).toBe('not-a-code');
  });
});
