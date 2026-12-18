import { describe, expect, it } from 'vitest';

import { applyMissionReplacements } from './applyMissionReplacements';

describe('applyMissionReplacements', () => {
  it('moves the mark of a renamed mission to its new id', () => {
    const replacements = [{ kind: 'missions', old: 'old-job', new: 'side-job' }];
    expect(applyMissionReplacements(['opening', 'old-job'], replacements)).toEqual(['opening', 'side-job']);
  });

  it('keeps one mark when the new id is already marked', () => {
    const replacements = [{ kind: 'missions', old: 'old-job', new: 'side-job' }];
    expect(applyMissionReplacements(['old-job', 'side-job'], replacements)).toEqual(['side-job']);
  });

  it('leaves the marks as they are when no replacement of a mission touches them', () => {
    const replacements = [
      { kind: 'collectibles', old: 'old-job', new: 'side-job' },
      { kind: 'missions', old: 'gone', new: 'opening' },
    ];
    const missionIds = ['old-job'];
    expect(applyMissionReplacements(missionIds, replacements)).toBe(missionIds);
  });
});
