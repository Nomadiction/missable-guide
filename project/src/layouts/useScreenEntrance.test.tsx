import { act, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { enterScreen } from '../libs/kit/enterScreen';
import { installFakeBundleServer } from '../test/fakeBundleServer';
import { renderAppAt } from '../test/renderAppAt';

vi.mock('../libs/kit/enterScreen', () => ({ enterScreen: vi.fn() }));

const readSides = () => vi.mocked(enterScreen).mock.calls.map(([, side]) => side);

describe('screen entrance', () => {
  beforeEach(() => {
    installFakeBundleServer();
    vi.mocked(enterScreen).mockClear();
  });

  it('brings a deeper screen from the right, the one gone back to from the left and another tab from below', async () => {
    const { router } = renderAppAt('/reference');
    await screen.findByRole('heading', { level: 1, name: 'Темы' });
    await act(() => router.navigate('/topic/money-ch2'));
    await act(() => router.navigate(-1));
    await act(() => router.navigate('/progress'));
    expect(readSides()).toEqual(['below', 'right', 'left', 'below']);
  });

  it('brings a screen from the side its link names, and the way back as before', async () => {
    const { router } = renderAppAt('/chapter/2');
    await screen.findByRole('heading', { level: 1, name: 'Глава 2: название' });
    await act(() => router.navigate('/chapter/1', { state: { side: 'left' } }));
    await act(() => router.navigate('/progress', { state: { side: 'right' } }));
    await act(() => router.navigate(-1));
    expect(readSides()).toEqual(['below', 'left', 'right', 'below']);
  });

  it('stays still when only a filter of the same screen changes', async () => {
    const { router } = renderAppAt('/topic/money-ch2');
    await screen.findByRole('heading', { level: 1 });
    await act(() => router.navigate('/topic/money-ch2?missable=1', { replace: true }));
    expect(readSides()).toEqual(['below']);
  });
});
