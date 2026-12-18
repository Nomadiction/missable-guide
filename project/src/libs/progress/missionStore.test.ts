import { describe, expect, it } from 'vitest';

import { createMemoryStorage } from '../../test/memoryStorage';
import { MISSIONS_KEY } from './constants/progressKey';
import { readDoneMissions, writeDoneMissions } from './missionStore';

describe('missionStore', () => {
  it('reads back what it wrote, under a key of its own', async () => {
    const storage = createMemoryStorage();
    await writeDoneMissions(storage, ['opening', 'side-job']);
    expect(await readDoneMissions(storage)).toEqual(['opening', 'side-job']);
    expect([...storage.values.keys()]).toEqual([MISSIONS_KEY]);
  });

  it('keeps the ids and drops the rest', async () => {
    const stored = JSON.stringify(['opening', 7, null, 'side-job']);
    expect(await readDoneMissions(createMemoryStorage({ [MISSIONS_KEY]: stored }))).toEqual(['opening', 'side-job']);
  });

  it.each([
    ['missing', undefined],
    ['not JSON', '[not json'],
    ['an object', '{"opening": true}'],
  ])('reads a record that is %s as no marks', async (_, stored) => {
    const storage = createMemoryStorage(stored === undefined ? {} : { [MISSIONS_KEY]: stored });
    expect(await readDoneMissions(storage)).toEqual([]);
  });
});
