import type { Mission } from '../../../libs/bundle/bundleTypes';

// The facts of a mission with its own first: the fewer missions rest on a fact, the more it says about this one. A
// fact that lists the whole chapter goes last.
export function sortByCloseness(factIds: readonly string[], missions: readonly Mission[]): string[] {
  const countMissions = (factId: string) => missions.filter((mission) => mission.facts.includes(factId)).length;
  const counts = new Map(factIds.map((factId) => [factId, countMissions(factId)]));
  return [...factIds].sort((left, right) => (counts.get(left) ?? 0) - (counts.get(right) ?? 0));
}
