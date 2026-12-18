import { describe, expect, it } from 'vitest';

import { BundleRequestError } from '../bundle/BundleRequestError';
import { createQueryClient } from './createQueryClient';

const readRetryPolicy = () => {
  const retry = createQueryClient().getDefaultOptions().queries?.retry;
  if (typeof retry !== 'function') {
    throw new Error('the retry policy must be a function');
  }
  return retry;
};

describe('createQueryClient', () => {
  it('retries a dropped connection once', () => {
    const retry = readRetryPolicy();
    const dropped = new BundleRequestError('bundle/data.json', 503);
    expect(retry(0, dropped)).toBe(true);
    expect(retry(1, dropped)).toBe(false);
    expect(retry(0, new TypeError('Failed to fetch'))).toBe(true);
  });

  it('does not retry a file the host does not have', () => {
    expect(readRetryPolicy()(0, new BundleRequestError('bundle/data.json', 404))).toBe(false);
  });
});
