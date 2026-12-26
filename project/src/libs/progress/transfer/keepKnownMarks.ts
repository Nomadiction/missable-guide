import type { IdReplacement, MainFile } from '../../bundle/bundleTypes';
import { applyCountReplacements } from '../applyCountReplacements';
import { applyMarkReplacements } from '../applyMarkReplacements';
import { COLLECTIBLE_KIND, FACT_KIND, GUIDE_KIND, LOCATION_KIND, MISSION_KIND } from '../constants/replacementKinds';
import { joinSteps } from '../joinSteps';
import { buildFullMask } from '../stepMask';
import type { SavedMarks } from './savedMarks';

type KnownRecords = Pick<MainFile, 'collectibles' | 'missions' | 'facts' | 'locations' | 'guides'>;

// The marks of records this build has, under their ids of today. A code from an older build may name renamed records,
// and a spoilt one may hold anything, which would take up the room Telegram gives the real marks.
export function keepKnownMarks(marks: SavedMarks, data: KnownRecords, replacements: IdReplacement[]): SavedMarks {
  const totals = new Map(data.collectibles.map(({ id, total }) => [id, total ?? 0]));
  const fullMasks = new Map(data.guides.map(({ id, steps }) => [id, buildFullMask(steps)]));
  return {
    counts: keepNumbers(
      applyCountReplacements(marks.counts, COLLECTIBLE_KIND, replacements, Math.max),
      totals,
      Math.min,
    ),
    missions: keepIds(applyMarkReplacements(marks.missions, MISSION_KIND, replacements), data.missions),
    facts: keepIds(applyMarkReplacements(marks.facts, FACT_KIND, replacements), data.facts),
    locations: keepIds(applyMarkReplacements(marks.locations, LOCATION_KIND, replacements), data.locations),
    steps: keepNumbers(
      applyCountReplacements(marks.steps, GUIDE_KIND, replacements, joinSteps),
      fullMasks,
      (mask, full) => mask & full,
    ),
  };
}

function keepIds(ids: string[], records: { id: string }[]): string[] {
  const known = new Set(records.map(({ id }) => id));
  return ids.filter((id) => known.has(id));
}

// A number cut down to what its record can hold. One of 0 says nothing, so it is left out.
function keepNumbers(
  numbers: Record<string, number>,
  limits: ReadonlyMap<string, number>,
  cut: (number: number, limit: number) => number,
): Record<string, number> {
  return Object.fromEntries(
    Object.entries(numbers)
      .map(([id, number]) => [id, cut(number, limits.get(id) ?? 0)] as const)
      .filter(([, number]) => number > 0),
  );
}
