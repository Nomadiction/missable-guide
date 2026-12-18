import { describe, expect, it } from 'vitest';

import { createMemoryStorage } from '../../test/memoryStorage';
import { SETTINGS_KEY } from './constants/settingsKey';
import { clearSettings, readSettings, writeSettings } from './settingsStore';
import type { AppSettings } from './settingsTypes';

const SETTINGS: AppSettings = { language: 'en', chapter: 'done', spoilerMode: 'all' };

describe('settingsStore', () => {
  it('reads back what it wrote', async () => {
    const storage = createMemoryStorage();
    await writeSettings(storage, SETTINGS);
    expect(await readSettings(storage)).toEqual(SETTINGS);
  });

  it('reads nothing after the record was cleared', async () => {
    const storage = createMemoryStorage();
    await writeSettings(storage, SETTINGS);
    await clearSettings(storage);
    expect(await readSettings(storage)).toBeNull();
  });

  it('reads nothing before the first launch', async () => {
    expect(await readSettings(createMemoryStorage())).toBeNull();
  });

  it.each([
    ['an unknown language', { ...SETTINGS, language: 'de' }],
    ['an unknown spoiler mode', { ...SETTINGS, spoilerMode: 'some' }],
    ['a negative chapter', { ...SETTINGS, chapter: -1 }],
    ['a fractional chapter', { ...SETTINGS, chapter: 2.5 }],
  ])('drops a record with %s instead of misreading it', async (_, stored) => {
    expect(await readSettings(createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(stored) }))).toBeNull();
  });

  it('drops a record that is not JSON', async () => {
    expect(await readSettings(createMemoryStorage({ [SETTINGS_KEY]: '{not json' }))).toBeNull();
  });
});
