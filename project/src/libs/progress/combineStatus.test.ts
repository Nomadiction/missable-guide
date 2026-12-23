import { describe, expect, it } from 'vitest';

import { combineStatus } from './combineStatus';
import type { ProgressStatuses } from './progressTypes';

const STATUSES: ProgressStatuses = {
  counts: 'ready',
  missions: 'ready',
  facts: 'loading',
  locations: 'failed',
  steps: 'ready',
};

describe('combineStatus', () => {
  it('is ready once every needed record is, whatever the others do', () => {
    expect(combineStatus(STATUSES, ['counts', 'missions'])).toBe('ready');
  });

  it('waits for a needed record and fails with one', () => {
    expect(combineStatus(STATUSES, ['missions', 'facts'])).toBe('loading');
    expect(combineStatus(STATUSES, ['facts', 'locations'])).toBe('failed');
  });
});
