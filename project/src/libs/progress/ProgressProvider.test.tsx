import { act, render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { createMemoryStorage } from '../../test/memoryStorage';
import type { KeyValueStorage } from '../storage/keyValueStorage';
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
  return { storage, seen: renderOn(storage) };
}

function renderOn(storage: KeyValueStorage) {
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
  return seen;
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

  it('moves the mark of a renamed fact to its new id', async () => {
    const { storage, seen } = renderProvider();
    await waitFor(() => expect(seen.current?.statuses.facts).toBe('ready'));
    act(() => seen.current?.markFact('old-fact', true));
    act(() => seen.current?.applyReplacements([{ kind: 'facts', old: 'old-fact', new: 'new-fact' }]));
    await waitFor(() => expect(storage.values.get(FACTS_KEY)).toBe('["new-fact"]'));
  });

  it('reads back the marks of facts that do not fit one value, and clears every part of them on a reset', async () => {
    const { storage, seen } = renderProvider();
    await waitFor(() => expect(seen.current?.statuses.facts).toBe('ready'));
    // 134 ids of 57 letters take 8040 characters of the 8192 two values hold.
    const facts = Array.from({ length: 134 }, (_, index) => String(index).padStart(57, 'f'));
    const marks = { counts: {}, missions: [], facts, locations: [], steps: {} };
    await act(() => seen.current?.addMarks(marks, []) ?? Promise.resolve());
    expect(storage.values.get(FACTS_KEY)).toMatch(/,2\]$/);
    expect(storage.values.get(`${FACTS_KEY}_2`)).toContain(facts.at(-1));
    const reopened = renderOn(storage);
    await waitFor(() => expect(reopened.current?.doneFacts.size).toBe(facts.length));
    await act(() => seen.current?.reset() ?? Promise.resolve());
    expect(storage.values.get(FACTS_KEY)).toBe('[]');
    expect(storage.values.get(`${FACTS_KEY}_2`)).toBe('[]');
  });

  it('reads back the steps of guides that do not fit one value, and clears every part of them on a reset', async () => {
    const { storage, seen } = renderProvider();
    await waitFor(() => expect(seen.current?.statuses.steps).toBe('ready'));
    // 100 ids of 55 letters take 6000 characters with their masks.
    const steps = Object.fromEntries(Array.from({ length: 100 }, (_, index) => [String(index).padStart(55, 'g'), 5]));
    const marks = { counts: {}, missions: [], facts: [], locations: [], steps };
    await act(() => seen.current?.addMarks(marks, []) ?? Promise.resolve());
    const reopened = renderOn(storage);
    await waitFor(() => expect(reopened.current?.stepMasks).toEqual(steps));
    await act(() => seen.current?.reset() ?? Promise.resolve());
    expect(storage.values.get(STEPS_KEY)).toBe('{}');
    expect(storage.values.get(`${STEPS_KEY}_2`)).toBe('{}');
  });

  it('keeps the steps ticked in either copy of a guide that both parts hold', async () => {
    const storage = createMemoryStorage({ [STEPS_KEY]: '{"guide":5,"_parts":2}', [`${STEPS_KEY}_2`]: '{"guide":18}' });
    const seen = renderOn(storage);
    // Steps 1 and 3 from one copy, 2 and 5 from the other.
    await waitFor(() => expect(seen.current?.stepMasks).toEqual({ guide: 23 }));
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

  it('refuses a transfer while one kind of marks is not read, so no part of it is silently left out', async () => {
    const { storage, seen } = renderProvider(FACTS_KEY);
    await waitFor(() => expect(seen.current?.statuses).toMatchObject({ missions: 'ready', facts: 'failed' }));
    const marks = { counts: { cards: 1 }, missions: ['side-job'], facts: ['gun'], locations: [], steps: {} };
    await expect(seen.current?.addMarks(marks, [])).rejects.toThrow('not read');
    expect(storage.setItem).not.toHaveBeenCalled();
  });
});
