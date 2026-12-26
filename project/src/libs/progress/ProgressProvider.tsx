import { useCallback, useMemo, type ReactNode } from 'react';

import type { Guide, IdReplacement } from '../bundle/bundleTypes';
import type { KeyValueStorage } from '../storage/keyValueStorage';
import { joinIdChanges } from '../storage/joins/joinIdChanges';
import { joinNumberChanges } from '../storage/joins/joinNumberChanges';
import { useStoredRecord, type RecordRules, type StoredRecord } from '../storage/useStoredRecord';
import { applyCountReplacements } from './applyCountReplacements';
import { applyMarkReplacements } from './applyMarkReplacements';
import { COLLECTIBLE_KIND, FACT_KIND, GUIDE_KIND, LOCATION_KIND, MISSION_KIND } from './constants/replacementKinds';
import {
  FACTS_KEY,
  FACTS_MAX_PARTS,
  LOCATIONS_KEY,
  LOCATIONS_MAX_PARTS,
  MISSIONS_KEY,
  PROGRESS_KEY,
  STEPS_KEY,
  STEPS_MAX_PARTS,
} from './constants/progressKey';
import { createCountStore } from './createCountStore';
import { createDoneMarkStore } from './createDoneMarkStore';
import { joinCount } from './joinCount';
import { joinStepMask } from './joinStepMask';
import { joinSteps } from './joinSteps';
import { ProgressContext } from './ProgressContext';
import type { CollectedCounts, ProgressStatuses, StepMasks } from './progressTypes';
import { finishFullGuides } from './transfer/finishFullGuides';
import { mergeMarks } from './transfer/mergeMarks';
import type { SavedMarks } from './transfer/savedMarks';
import { useDoneMarks } from './useDoneMarks';

interface ProgressProviderProps {
  storage: KeyValueStorage;
  children: ReactNode;
}

const COUNTS: RecordRules<CollectedCounts> = {
  ...createCountStore(PROGRESS_KEY),
  join: (base, own, other) => joinNumberChanges(base, own, other, joinCount),
  empty: {},
};
const STEPS: RecordRules<StepMasks> = {
  ...createCountStore(STEPS_KEY, { maxParts: STEPS_MAX_PARTS, join: joinSteps }),
  join: (base, own, other) => joinNumberChanges(base, own, other, joinStepMask),
  empty: {},
};
const DONE_MARKS = { join: joinIdChanges, empty: [] };
const MISSIONS: RecordRules<string[]> = { ...createDoneMarkStore(MISSIONS_KEY), ...DONE_MARKS };
const FACTS: RecordRules<string[]> = { ...createDoneMarkStore(FACTS_KEY, FACTS_MAX_PARTS), ...DONE_MARKS };
const LOCATIONS: RecordRules<string[]> = { ...createDoneMarkStore(LOCATIONS_KEY, LOCATIONS_MAX_PARTS), ...DONE_MARKS };

// What every record offers whatever it holds, so the notices and retries treat counts and marks alike.
type AnyRecord = Pick<StoredRecord<unknown>, 'status' | 'saveFailed' | 'clear' | 'resave' | 'retry'>;

export function ProgressProvider({ storage, children }: ProgressProviderProps) {
  const counts = useStoredRecord(storage, COUNTS);
  const missions = useDoneMarks(storage, MISSIONS);
  const facts = useDoneMarks(storage, FACTS);
  const locations = useDoneMarks(storage, LOCATIONS);
  const steps = useStoredRecord(storage, STEPS);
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
  const undoCount = useCallback(
    (collectionId: string, saved: number, previous: number) => {
      if (counts.latest.current[collectionId] === saved) {
        saveCount(collectionId, previous);
      }
    },
    [counts.latest, saveCount],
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
  const retrySave = useCallback(async () => {
    await Promise.all(records.filter((record) => record.saveFailed).map((record) => record.resave()));
  }, [records]);
  const retry = useCallback(() => {
    records.filter((record) => record.status === 'failed').forEach((record) => record.retry());
  }, [records]);
  const reset = useCallback(async () => {
    await Promise.all(records.map((record) => record.clear()));
  }, [records]);
  const addMarks = useCallback(
    async (added: SavedMarks, guides: readonly Guide[]) => {
      // A record that was not read may hold marks these lack, so nothing is written until all of them are read.
      if (records.some((record) => record.status !== 'ready')) {
        throw new Error('Marks not read yet');
      }
      const own: SavedMarks = {
        counts: counts.latest.current,
        missions: missions.record.latest.current,
        facts: facts.record.latest.current,
        locations: locations.record.latest.current,
        steps: steps.latest.current,
      };
      const both = finishFullGuides(mergeMarks(own, added), guides);
      await Promise.all([
        counts.store(both.counts),
        missions.record.store(both.missions),
        facts.record.store(both.facts),
        locations.record.store(both.locations),
        steps.store(both.steps),
      ]);
    },
    [records, counts, missions, facts, locations, steps],
  );
  const applyReplacements = useCallback(
    (replacements: IdReplacement[]) => {
      moveRecord(counts, (value) => applyCountReplacements(value, COLLECTIBLE_KIND, replacements, Math.max));
      moveRecord(missions.record, (ids) => applyMarkReplacements(ids, MISSION_KIND, replacements));
      moveRecord(facts.record, (ids) => applyMarkReplacements(ids, FACT_KIND, replacements));
      moveRecord(locations.record, (ids) => applyMarkReplacements(ids, LOCATION_KIND, replacements));
      moveRecord(steps, (value) => applyCountReplacements(value, GUIDE_KIND, replacements, joinSteps));
    },
    [counts, missions, facts, locations, steps],
  );

  const saveFailed = records.some((record) => record.saveFailed);
  const value = useMemo(
    () => ({
      statuses,
      counts: counts.value,
      doneMissions: missions.ids,
      doneFacts: facts.ids,
      doneLocations: locations.ids,
      stepMasks: steps.value,
      saveFailed,
      saveCount,
      undoCount,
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
      saveCount,
      undoCount,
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

// A record that was not read holds nothing to move, so nothing is written over the stored one.
function moveRecord<T>(record: StoredRecord<T>, move: (value: T) => T): void {
  const moved = move(record.latest.current);
  if (moved !== record.latest.current) {
    void record.store(moved);
  }
}
