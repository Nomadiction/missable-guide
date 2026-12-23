import { useCallback, useMemo, type ReactNode } from 'react';

import type { IdReplacement } from '../bundle/bundleTypes';
import type { KeyValueStorage } from '../storage/keyValueStorage';
import { useStoredRecord, type StoredRecord } from '../storage/useStoredRecord';
import { applyCountReplacements } from './applyCountReplacements';
import { applyMarkReplacements } from './applyMarkReplacements';
import { LOCATION_KIND, MISSION_KIND } from './constants/replacementKinds';
import { FACTS_KEY, LOCATIONS_KEY, MISSIONS_KEY } from './constants/progressKey';
import { createDoneMarkStore } from './createDoneMarkStore';
import { ProgressContext } from './ProgressContext';
import { readProgress, writeProgress } from './progressStore';
import type { CollectedCounts, ProgressStatuses } from './progressTypes';
import { NO_MARKS, useDoneMarks } from './useDoneMarks';

interface ProgressProviderProps {
  storage: KeyValueStorage;
  children: ReactNode;
}

const NO_COUNTS: CollectedCounts = {};
// Made once, since a new store on every render would read the storage again.
const MISSION_STORE = createDoneMarkStore(MISSIONS_KEY);
const FACT_STORE = createDoneMarkStore(FACTS_KEY);
const LOCATION_STORE = createDoneMarkStore(LOCATIONS_KEY);

// What every record offers whatever it holds, so the notices and retries treat counts and marks alike.
type AnyRecord = Pick<
  StoredRecord<unknown>,
  'status' | 'saveFailed' | 'changedElsewhere' | 'resave' | 'retry' | 'dismissChangedElsewhere'
>;

export function ProgressProvider({ storage, children }: ProgressProviderProps) {
  const counts = useStoredRecord(storage, readProgress, writeProgress, NO_COUNTS);
  const missions = useDoneMarks(storage, MISSION_STORE);
  const facts = useDoneMarks(storage, FACT_STORE);
  const locations = useDoneMarks(storage, LOCATION_STORE);
  const records = useMemo<AnyRecord[]>(
    () => [counts, missions.record, facts.record, locations.record],
    [counts, missions, facts, locations],
  );
  const statuses = useMemo<ProgressStatuses>(
    () => ({
      counts: counts.status,
      missions: missions.record.status,
      facts: facts.record.status,
      locations: locations.record.status,
    }),
    [counts.status, missions.record.status, facts.record.status, locations.record.status],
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
    await Promise.all([counts.store(NO_COUNTS), ...marks]);
  }, [counts, missions, facts, locations]);
  const applyReplacements = useCallback(
    (replacements: IdReplacement[]) => {
      moveRecord(counts, (value) => applyCountReplacements(value, replacements));
      moveRecord(missions.record, (ids) => applyMarkReplacements(ids, MISSION_KIND, replacements));
      moveRecord(locations.record, (ids) => applyMarkReplacements(ids, LOCATION_KIND, replacements));
    },
    [counts, missions, locations],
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
      saveFailed,
      changedElsewhere,
      dismissChangedElsewhere,
      saveCount,
      markMission: missions.mark,
      markFact: facts.mark,
      markLocation: locations.mark,
      retrySave,
      retry,
      reset,
      applyReplacements,
    }),
    [
      statuses,
      counts.value,
      missions,
      facts,
      locations,
      saveFailed,
      changedElsewhere,
      dismissChangedElsewhere,
      saveCount,
      retrySave,
      retry,
      reset,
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
