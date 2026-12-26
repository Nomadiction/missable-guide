import { describe, expect, it } from 'vitest';

import { joinSettings } from './joinSettings';
import type { AppSettings } from './settingsTypes';

const BASE: AppSettings = { language: 'ru', chapter: 2, spoilerMode: 'my-chapter' };

describe('joinSettings', () => {
  it('keeps the answer picked here and takes the rest from the other device', () => {
    const own: AppSettings = { ...BASE, textSize: 'large' };
    const other: AppSettings = { ...BASE, chapter: 4 };
    expect(joinSettings(BASE, own, other)).toEqual({ ...BASE, chapter: 4, textSize: 'large' });
  });

  it('keeps the answer picked here when the other device changed the same one', () => {
    expect(joinSettings(BASE, { ...BASE, chapter: 3 }, { ...BASE, chapter: 4 })).toEqual({ ...BASE, chapter: 3 });
  });

  it('forgets the answers another device deleted, unless one was picked here since', () => {
    expect(joinSettings(BASE, { ...BASE }, null)).toBeNull();
    expect(joinSettings(BASE, { ...BASE, chapter: 3 }, null)).toEqual({ ...BASE, chapter: 3 });
  });

  it('takes the answers given on the other device when there are none here', () => {
    expect(joinSettings(null, null, BASE)).toEqual(BASE);
  });
});
