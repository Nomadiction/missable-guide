import { describe, expect, it } from 'vitest';

import { STRINGS } from '../../../libs/i18n/constants/strings';
import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { groupBindingsByContext } from './groupBindingsByContext';

describe('groupBindingsByContext', () => {
  it('orders known contexts as the game does, puts unknown ones last and drops empty groups', () => {
    const groups = groupBindingsByContext(MAIN_FILE.controls, STRINGS.ru);
    const keys = groups.map((group) => group.key);
    expect(keys.at(-1)).toBe('other');
    expect(keys.indexOf('on_foot')).toBeLessThan(keys.indexOf('vehicle'));
    expect(groups.every((group) => group.bindings.length > 0)).toBe(true);
    expect(groups.find((group) => group.key === 'other')?.bindings.map((binding) => binding.context)).toEqual([
      'jetpack',
    ]);
  });
});
