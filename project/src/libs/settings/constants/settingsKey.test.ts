import { describe, expect, it } from 'vitest';

import { SETTINGS_KEY } from './settingsKey';

// The rule of core.telegram.org/bots/webapps for CloudStorage keys. The SDK passes a key through unchecked, and the
// client rejects a bad one, so inside Telegram the settings could never be read.
const CLOUD_STORAGE_KEY = /^[A-Za-z0-9_-]{1,128}$/;

describe('SETTINGS_KEY', () => {
  it('is a key Telegram CloudStorage accepts', () => {
    expect(SETTINGS_KEY).toMatch(CLOUD_STORAGE_KEY);
  });
});
