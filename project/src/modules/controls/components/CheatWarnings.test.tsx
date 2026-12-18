import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { Cheat } from '../../../libs/bundle/bundleTypes';
import { SETTINGS_KEY } from '../../../libs/settings/constants/settingsKey';
import { SettingsProvider } from '../../../libs/settings/SettingsProvider';
import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { CHAPTER_TWO } from '../../../test/fixtures/settingsFixture';
import { createMemoryStorage } from '../../../test/memoryStorage';
import { CheatWarnings } from './CheatWarnings';

function buildCheat(change: Partial<Cheat>): Cheat {
  const [cheat] = MAIN_FILE.cheats;
  if (!cheat) {
    throw new Error('The fixture has no cheat to start from.');
  }
  return { ...cheat, ...change };
}

// The warnings sit before a marker line, so the test waits for the settings to load before it looks.
async function renderWarnings(cheats: Cheat[]) {
  render(
    <SettingsProvider storage={createMemoryStorage({ [SETTINGS_KEY]: JSON.stringify(CHAPTER_TWO) })}>
      <CheatWarnings cheats={cheats} />
      <p>Коды ниже</p>
    </SettingsProvider>,
  );
  return (await screen.findByText('Коды ниже')).parentElement;
}

describe('CheatWarnings', () => {
  it('warns only about what the shown codes switch off', async () => {
    const page = await renderWarnings([buildCheat({ disables_trophies: false, disables_saves: true })]);
    expect(page).toHaveTextContent(/сохран/i);
    expect(page).not.toHaveTextContent(/трофе/i);
  });

  it('says nothing when no code switches anything off', async () => {
    const page = await renderWarnings([buildCheat({ disables_trophies: false, disables_saves: false })]);
    expect(page?.children).toHaveLength(1);
  });
});
