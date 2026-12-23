import { act, render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { createMemoryStorage } from '../../test/memoryStorage';
import { StaleCopyError } from '../storage/StaleCopyError';
import { FACTS_KEY, MISSIONS_KEY, PROGRESS_KEY, STEPS_KEY } from './constants/progressKey';
import type { ProgressContextValue } from './ProgressContext';
import { ProgressProvider } from './ProgressProvider';
import { useProgress } from './useProgress';

function renderProvider(failingKey?: string) {
  const stored = createMemoryStorage({ [PROGRESS_KEY]: '{"cards":3}', [MISSIONS_KEY]: '["opening"]' });
  const storage = {
    ...stored,
    getItem: (key: string) => (key === failingKey ? Promise.reject(new Error('offline')) : stored.getItem(key)),
    setItem: vi.fn(stored.setItem),
  };
  const seen: { current: ProgressContextValue | null } = { current: null };
  function Probe() {
    seen.current = useProgress();
    return null;
  }
  render(
    <ProgressProvider storage={storage}>
      <Probe />
    </ProgressProvider>,
  );
  return { storage, seen };
}

describe('ProgressProvider', () => {
  it('writes no mission mark while the stored missions could not be read, so they are not erased', async () => {
    const { storage, seen } = renderProvider(MISSIONS_KEY);
    await waitFor(() => expect(seen.current?.statuses.missions).toBe('failed'));
    seen.current?.markMission('side-job', true);
    seen.current?.applyReplacements([{ kind: 'missions', old: 'opening', new: 'side-job' }]);
    // A macrotask lets every queued write run, however many awaits the queue takes.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('writes no count while the stored counts could not be read, so they are not erased', async () => {
    const { storage, seen } = renderProvider(PROGRESS_KEY);
    await waitFor(() => expect(seen.current?.statuses.counts).toBe('failed'));
    seen.current?.saveCount('cards', 4);
    // A macrotask lets every queued write run, however many awaits the queue takes.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('writes no step while the stored steps could not be read, so they are not erased', async () => {
    const { storage, seen } = renderProvider(STEPS_KEY);
    await waitFor(() => expect(seen.current?.statuses.steps).toBe('failed'));
    seen.current?.saveSteps('grab-shotgun', 1);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it('moves the steps of a renamed guide to its new id, and clears them with every other mark', async () => {
    const { storage, seen } = renderProvider();
    await waitFor(() => expect(seen.current?.statuses.steps).toBe('ready'));
    act(() => seen.current?.saveSteps('old-guide', 5));
    act(() => seen.current?.applyReplacements([{ kind: 'guides', old: 'old-guide', new: 'new-guide' }]));
    await waitFor(() => expect(storage.values.get(STEPS_KEY)).toBe('{"new-guide":5}'));
    await act(() => seen.current?.reset() ?? Promise.resolve());
    expect(storage.values.get(STEPS_KEY)).toBe('{}');
  });

  it('marks missions while another record could not be read', async () => {
    const { storage, seen } = renderProvider(FACTS_KEY);
    await waitFor(() => expect(seen.current?.statuses).toMatchObject({ missions: 'ready', facts: 'failed' }));
    seen.current?.markMission('side-job', true);
    seen.current?.markFact('motel-shotgun', true);
    await waitFor(() => expect(storage.setItem).toHaveBeenCalledWith(MISSIONS_KEY, '["opening","side-job"]'));
    expect(storage.setItem).toHaveBeenCalledTimes(1);
  });

  it('keeps the two records apart: a count is written without touching the missions', async () => {
    const { storage, seen } = renderProvider();
    await waitFor(() => expect(seen.current?.statuses.counts).toBe('ready'));
    seen.current?.saveCount('cards', 4);
    await waitFor(() => expect(storage.setItem).toHaveBeenCalledWith(PROGRESS_KEY, '{"cards":4}'));
    expect(storage.setItem).toHaveBeenCalledTimes(1);
  });

  it('reads the counts again when a save finds them changed on another device, and shows the fresh ones', async () => {
    const stored = createMemoryStorage({ [PROGRESS_KEY]: '{"cards":3}', [MISSIONS_KEY]: '[]' });
    const storage = {
      ...stored,
      // As the device copy does: the other device wrote 7, so this save is refused.
      setItem: vi.fn(async (key: string) => {
        stored.values.set(key, '{"cards":7}');
        throw new StaleCopyError(key);
      }),
    };
    const seen: { current: ProgressContextValue | null } = { current: null };
    function Probe() {
      seen.current = useProgress();
      return null;
    }
    render(
      <ProgressProvider storage={storage}>
        <Probe />
      </ProgressProvider>,
    );
    await waitFor(() => expect(seen.current?.statuses.counts).toBe('ready'));
    seen.current?.saveCount('cards', 4);
    await waitFor(() => expect(seen.current?.counts).toEqual({ cards: 7 }));
    expect(seen.current?.statuses.counts).toBe('ready');
    expect(seen.current?.saveFailed).toBe(false);
  });
});
