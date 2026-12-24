import { useCallback, useMemo, type ReactNode } from 'react';

import type { Guide, IdReplacement } from '../bundle/bundleTypes';
import type { KeyValueStorage } from '../storage/keyValueStorage';
import { useStoredRecord, type StoredRecord } from '../storage/useStoredRecord';
import { applyCountReplacements } from './applyCountReplacements';
import { applyMarkReplacements } from './applyMarkReplacements';
import { COLLECTIBLE_KIND, GUIDE_KIND, LOCATION_KIND, MISSION_KIND } from './constants/replacementKinds';
import {
  FACTS_KEY,
  LOCATIONS_KEY,
  LOCATIONS_MAX_PARTS,
  MISSIONS_KEY,
  PROGRESS_KEY,
  STEPS_KEY,
} from './constants/progressKey';
import { createCountStore } from './createCountStore';
import { createDoneMarkStore } from './createDoneMarkStore';
import { ProgressContext } from './ProgressContext';
import type { CollectedCounts, ProgressStatuses, StepMasks } from './progressTypes';
import { finishFullGuides } from './transfer/finishFullGuides';
import { mergeMarks } from './transfer/mergeMarks';
import type { SavedMarks } from './transfer/savedMarks';
import { NO_MARKS, useDoneMarks } from './useDoneMarks';

interface ProgressProviderProps {
  storage: KeyValueStorage;
  children: ReactNode;
}

const NO_COUNTS: CollectedCounts = {};
const NO_STEPS: StepMasks = {};
// Made once, since a new store on every render would read the storage again.
const COUNT_STORE = createCountStore(PROGRESS_KEY);
const STEP_STORE = createCountStore(STEPS_KEY);
const MISSION_STORE = createDoneMarkStore(MISSIONS_KEY);
const FACT_STORE = createDoneMarkStore(FACTS_KEY);
const LOCATION_STORE = createDoneMarkStore(LOCATIONS_KEY, LOCATIONS_MAX_PARTS);

// What every record offers whatever it holds, so the notices and retries treat counts and marks alike.
type AnyRecord = Pick<
  StoredRecord<unknown>,
  'status' | 'saveFailed' | 'changedElsewhere' | 'resave' | 'retry' | 'dismissChangedElsewhere'
>;

export function ProgressProvider({ storage, children }: ProgressProviderProps) {
  const counts = useStoredRecord(storage, COUNT_STORE.read, COUNT_STORE.write, NO_COUNTS);
  const missions = useDoneMarks(storage, MISSION_STORE);
  const facts = useDoneMarks(storage, FACT_STORE);
  const locations = useDoneMarks(storage, LOCATION_STORE);
  const steps = useStoredRecord(storage, STEP_STORE.read, STEP_STORE.write, NO_STEPS);
  const records = useMemo<AnyRecord[]>(
    () => [counts, missions.record, facts.record, locations.record, steps],
    [counts, missions, facts, locations, steps],
  );
  const statuses = useMemo<ProgressStatuses>(
    () => ({
      counts: counts.status,
      missions: missions.record.status,
      facts: facts.record.status,
      locations: locations.record.status,
      steps: steps.status,
    }),
    [counts.status, missions.record.status, facts.record.status, locations.record.status, steps.status],
  );

  const saveCount = useCallback(
    (collectionId: string, count: number) => {
      // A write after a failed read would erase the counts that could not be read.
      if (counts.status === 'ready') {
        void counts.store({ ...counts.latest.current, [collectionId]: count });
      }
    },
    [counts],
  );
  const saveSteps = useCallback(
    (guideId: string, mask: number) => {
      const current = steps.latest.current;
      // A write after a failed read would erase the steps that could not be read.
      if (steps.status !== 'ready' || (current[guideId] ?? 0) === mask) {
        return;
      }
      const rest = Object.fromEntries(Object.entries(current).filter(([id]) => id !== guideId));
      void steps.store(mask === 0 ? rest : { ...rest, [guideId]: mask });
    },
    [steps],
  );
  const retrySave = useCallback(() => {
    records.filter((record) => record.saveFailed).forEach((record) => record.resave());
  }, [records]);
  const dismissChangedElsewhere = useCallback(() => {
    records.forEach((record) => record.dismissChangedElsewhere());
  }, [records]);
  const retry = useCallback(() => {
    records.filter((record) => record.status === 'failed').forEach((record) => record.retry());
  }, [records]);
  const reset = useCallback(async () => {
    const marks = [missions, facts, locations].map(({ record }) => record.store(NO_MARKS));
    await Promise.all([counts.store(NO_COUNTS), steps.store(NO_STEPS), ...marks]);
  }, [counts, missions, facts, locations, steps]);
  const addMarks = useCallback(
    async (added: SavedMarks, guides: readonly Guide[]) => {
      const own: SavedMarks = {
        counts: counts.latest.current,
        missions: missions.record.latest.current,
        facts: facts.record.latest.current,
        locations: locations.record.latest.current,
        steps: steps.latest.current,
      };
      const both = finishFullGuides(mergeMarks(own, added), guides);
      await Promise.all([
        storeRead(counts, both.counts),
        storeRead(missions.record, both.missions),
        storeRead(facts.record, both.facts),
        storeRead(locations.record, both.locations),
        storeRead(steps, both.steps),
      ]);
    },
    [counts, missions, facts, locations, steps],
  );
  const applyReplacements = useCallback(
    (replacements: IdReplacement[]) => {
      moveRecord(counts, (value) => applyCountReplacements(value, COLLECTIBLE_KIND, replacements));
      moveRecord(missions.record, (ids) => applyMarkReplacements(ids, MISSION_KIND, replacements));
      moveRecord(locations.record, (ids) => applyMarkReplacements(ids, LOCATION_KIND, replacements));
      moveRecord(steps, (value) => applyCountReplacements(value, GUIDE_KIND, replacements));
    },
    [counts, missions, locations, steps],
  );

  const saveFailed = records.some((record) => record.saveFailed);
  const changedElsewhere = records.some((record) => record.changedElsewhere);
  const value = useMemo(
    () => ({
      statuses,
      counts: counts.value,
      doneMissions: missions.ids,
      doneFacts: facts.ids,
      doneLocations: locations.ids,
      stepMasks: steps.value,
      saveFailed,
      changedElsewhere,
      dismissChangedElsewhere,
      saveCount,
      markMission: missions.mark,
      markFact: facts.mark,
      markLocation: locations.mark,
      saveSteps,
      retrySave,
      retry,
      reset,
      addMarks,
      applyReplacements,
    }),
    [
      statuses,
      counts.value,
      missions,
      facts,
      locations,
      steps.value,
      saveFailed,
      changedElsewhere,
      dismissChangedElsewhere,
      saveCount,
      saveSteps,
      retrySave,
      retry,
      reset,
      addMarks,
      applyReplacements,
    ],
  );
  return <ProgressContext value={value}>{children}</ProgressContext>;
}

// A record that was not read may hold marks this value lacks, so nothing is written over it.
async function storeRead<T>(record: StoredRecord<T>, value: T): Promise<void> {
  if (record.status === 'ready') {
    await record.store(value);
  }
}

// A record that was not read holds nothing to move, so nothing is written over the stored one.
function moveRecord<T>(record: StoredRecord<T>, move: (value: T) => T): void {
  const moved = move(record.latest.current);
  if (moved !== record.latest.current) {
    void record.store(moved);
  }
}
