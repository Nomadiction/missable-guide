import { describe, expect, it } from 'vitest';

import { joinMenuPath } from './joinMenuPath';

describe('joinMenuPath', () => {
  it('joins menu levels the way the game breadcrumbs read', () => {
    expect(joinMenuPath(['Settings', 'Controller', 'Control Scheme'])).toBe('Settings > Controller > Control Scheme');
  });
});
