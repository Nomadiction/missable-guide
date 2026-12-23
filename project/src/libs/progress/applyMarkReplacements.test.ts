import { describe, expect, it } from 'vitest';

import { applyMarkReplacements } from './applyMarkReplacements';

describe('applyMarkReplacements', () => {
  it('moves the mark of a renamed mission to its new id', () => {
    const replacements = [{ kind: 'missions', old: 'old-job', new: 'side-job' }];
    expect(applyMarkReplacements(['opening', 'old-job'], 'missions', replacements)).toEqual(['opening', 'side-job']);
  });

  it('keeps one mark when the new id is already marked', () => {
    const replacements = [{ kind: 'missions', old: 'old-job', new: 'side-job' }];
    expect(applyMarkReplacements(['old-job', 'side-job'], 'missions', replacements)).toEqual(['side-job']);
  });

  it('leaves the marks as they are when no replacement of a mission touches them', () => {
    const replacements = [
      { kind: 'collectibles', old: 'old-job', new: 'side-job' },
      { kind: 'missions', old: 'gone', new: 'opening' },
    ];
    const missionIds = ['old-job'];
    expect(applyMarkReplacements(missionIds, 'missions', replacements)).toBe(missionIds);
  });
});
