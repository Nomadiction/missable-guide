import { describe, expect, it } from 'vitest';

import type { Fact } from '../../../libs/bundle/bundleTypes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { pickById } from '../../../test/pickById';
import { opensByTap } from './opensByTap';

const SETTINGS: AppSettings = { language: 'ru', chapter: 2, spoilerMode: 'my-chapter' };

const opensFact = (fields: Partial<Fact>) =>
  opensByTap({ ...pickById(MAIN_FILE.facts, 'safe-buy'), ...fields }, SETTINGS);

describe('opensByTap', () => {
  it('closes an ending and an open fact that names a hidden trophy', () => {
    expect(opensFact({ spoiler: 3 })).toBe(true);
    expect(opensFact({ spoiler: 2, chapter_min: 2, names_hidden_trophy: true })).toBe(true);
    expect(opensFact({ spoiler: 2, chapter_min: 2 })).toBe(false);
  });

  it('leaves a fact of a later chapter to its stub, so it takes no button number', () => {
    expect(opensFact({ spoiler: 2, chapter_min: 3, names_hidden_trophy: true })).toBe(false);
  });
});
