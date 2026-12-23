import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { installFakeBundleServer } from '../test/fakeBundleServer';
import { PATCH_NOTES_URL } from '../test/fixtures/bundleFixture';
import { renderAppAt } from '../test/renderAppAt';

describe('patches page', () => {
  beforeEach(() => {
    installFakeBundleServer();
  });

  it('names the update the facts were checked on and lists updates newest first', async () => {
    renderAppAt('/settings/patches');
    expect(await screen.findByText('Факты сверены по обновлению 930.087.001 от 8 декабря 2026 г.')).toBeInTheDocument();
    const updates = within(screen.getByRole('list', { name: 'Обновления' })).getAllByRole('listitem');
    // A date never breaks between its words.
    expect(updates.map((row) => row.textContent)).toEqual([
      'Обновление 930.087.001, заметки Rockstar (откроется в браузере)8\u00a0декабря\u00a02026\u00a0г.',
      'Обновление PS5 01.002.00230\u00a0ноября\u00a02026\u00a0г.',
    ]);
  });

  it("links an update to Rockstar's notes only when the notes have a page", async () => {
    renderAppAt('/settings/patches');
    const links = within(await screen.findByRole('list', { name: 'Обновления' })).getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['заметки Rockstar (откроется в браузере)', PATCH_NOTES_URL],
    ]);
  });
});
