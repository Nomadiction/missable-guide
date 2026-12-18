import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { installFakeBundleServer } from '../test/fakeBundleServer';
import { renderAppAt } from '../test/renderAppAt';

describe('living reference', () => {
  beforeEach(() => {
    installFakeBundleServer();
  });

  // A palette, radius or class change shows up as a diff to read. Update the snapshot only after reading it.
  it('renders every kit piece the same way', async () => {
    renderAppAt('/kit', null);
    expect(await screen.findByRole('heading', { level: 1, name: 'Interface parts' })).toBeInTheDocument();
    expect(screen.getByRole('main').innerHTML).toMatchSnapshot();
  });
});
