import { useCallback, useMemo, type ReactNode } from 'react';

import type { IdReplacement } from '../bundle/bundleTypes';
import type { KeyValueStorage } from '../storage/keyValueStorage';
import { applyCountReplacements } from './applyCountReplacements';
import { applyMissionReplacements } from './applyMissionReplacements';
import { readDoneMissions, writeDoneMissions } from './missionStore';
import { ProgressContext } from './ProgressContext';
import { readProgress, writeProgress } from './progressStore';
import type { CollectedCounts } from './progressTypes';
import type { RecordStatus } from '../storage/recordStatus';
import { useStoredRecord, type StoredRecord } from '../storage/useStoredRecord';

interface ProgressProviderProps {
  storage: KeyValueStorage;
  children: ReactNode;
}

const NO_COUNTS: CollectedCounts = {};
const NO_MISSIONS: string[] = [];

export function ProgressProvider({ storage, children }: ProgressProviderProps) {
  const counts = useStoredRecord(storage, readProgress, writeProgress, NO_COUNTS);
  const missions = useStoredRecord(storage, readDoneMissions, writeDoneMissions, NO_MISSIONS);
  const status = combineStatus(counts.status, missions.status);

  const saveCount = useCallback(
    (collectionId: string, count: number) => {
      // A write after a failed read would erase the counts that could not be read.
      if (counts.status === 'ready') {
        void counts.store({ ...counts.latest.current, [collectionId]: count });
      }
    },
    [counts],
  );
  const markMission = useCallback(
    (missionId: string, done: boolean) => {
      // A write after a failed read would erase the marks that could not be read.
      if (missions.status !== 'ready') {
        return;
      }
      const rest = missions.latest.current.filter((doneId) => doneId !== missionId);
      void missions.store(done ? [...rest, missionId] : rest);
    },
    [missions],
  );
  const retrySave = useCallback(() => {
    resaveFailed(counts);
    resaveFailed(missions);
  }, [counts, missions]);
  const dismissChangedElsewhere = useCallback(() => {
    counts.dismissChangedElsewhere();
    missions.dismissChangedElsewhere();
  }, [counts, missions]);
  const retry = useCallback(() => {
    for (const record of [counts, missions]) {
      if (record.status === 'failed') {
        record.retry();
      }
    }
  }, [counts, missions]);
  const reset = useCallback(
    () => Promise.all([counts.store(NO_COUNTS), missions.store(NO_MISSIONS)]).then(() => undefined),
    [counts, missions],
  );
  const applyReplacements = useCallback(
    (replacements: IdReplacement[]) => {
      // Marks that were not read cannot be moved, and a write after a failed read would erase the stored ones.
      if (status !== 'ready') {
        return;
      }
      const movedCounts = applyCountReplacements(counts.latest.current, replacements);
      if (movedCounts !== counts.latest.current) {
        void counts.store(movedCounts);
      }
      const movedMissions = applyMissionReplacements(missions.latest.current, replacements);
      if (movedMissions !== missions.latest.current) {
        void missions.store(movedMissions);
      }
    },
    [status, counts, missions],
  );

  const doneMissions = useMemo(() => new Set(missions.value), [missions.value]);
  const saveFailed = counts.saveFailed || missions.saveFailed;
  const changedElsewhere = counts.changedElsewhere || missions.changedElsewhere;
  const value = useMemo(
    () => ({
      status,
      counts: counts.value,
      doneMissions,
      saveFailed,
      changedElsewhere,
      dismissChangedElsewhere,
      saveCount,
      markMission,
      retrySave,
      retry,
      reset,
      applyReplacements,
    }),
    [
      status,
      counts.value,
      doneMissions,
      saveFailed,
      changedElsewhere,
      dismissChangedElsewhere,
      saveCount,
      markMission,
      retrySave,
      retry,
      reset,
      applyReplacements,
    ],
  );
  return <ProgressContext value={value}>{children}</ProgressContext>;
}

function resaveFailed<T>(record: StoredRecord<T>): void {
  if (record.saveFailed) {
    void record.store(record.latest.current);
  }
}

// The screen waits for both records and offers a retry when either could not be read.
function combineStatus(...statuses: RecordStatus[]): RecordStatus {
  if (statuses.includes('failed')) {
    return 'failed';
  }
  return statuses.includes('loading') ? 'loading' : 'ready';
}
