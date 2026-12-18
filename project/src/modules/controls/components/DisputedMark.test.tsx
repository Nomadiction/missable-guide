import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { installFakeBundleServer } from '../../../test/fakeBundleServer';
import { renderAppAt } from '../../../test/renderAppAt';

describe('DisputedMark', () => {
  beforeEach(() => {
    installFakeBundleServer();
  });

  // A fact card marks a dispute in the danger tone, so a disputed setting has to look the same.
  it('uses the tone of the mark on a disputed fact card', async () => {
    renderAppAt('/game-settings');
    const [mark] = await screen.findAllByText('Спорный');
    expect(mark).toHaveAttribute('data-tone', 'danger');
  });
});
