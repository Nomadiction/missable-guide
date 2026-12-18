import { describe, expect, it } from 'vitest';

import type { Vehicle } from '../../../libs/bundle/bundleTypes';
import { STORY_DONE } from '../../../libs/settings/constants/storyDone';
import { MAIN_FILE } from '../../../test/fixtures/bundleFixture';
import { isVehicleTakeable } from './isVehicleTakeable';

const CHAPTERS = new Map(MAIN_FILE.chapters.map((chapter) => [chapter.id, chapter]));

function findVehicle(id: string): Vehicle {
  const vehicle = MAIN_FILE.vehicles.find((record) => record.id === id);
  if (!vehicle) {
    throw new Error(`no vehicle ${id} in the fixture`);
  }
  return vehicle;
}

describe('isVehicleTakeable', () => {
  it('takes a vehicle only inside its chapter window', () => {
    const bike = findVehicle('club-bike');
    expect([1, 2, 3].map((chapter) => isVehicleTakeable(bike, CHAPTERS, chapter))).toEqual([false, true, false]);
  });

  it('counts a finished story as past every window and before the story as ahead of it', () => {
    const bike = findVehicle('club-bike');
    expect(isVehicleTakeable(bike, CHAPTERS, STORY_DONE)).toBe(false);
    expect(isVehicleTakeable(bike, CHAPTERS, 0)).toBe(false);
  });

  it('takes a vehicle without a window, or with a chapter the bundle lacks, in any chapter', () => {
    expect(isVehicleTakeable(findVehicle('dock-runner'), CHAPTERS, STORY_DONE)).toBe(true);
    // With only a first chapter, a finished story is past it, so the vehicle stays takeable.
    const fromTwo = { ...findVehicle('dock-runner'), available_from: 'chapter-2' };
    expect(isVehicleTakeable(fromTwo, CHAPTERS, STORY_DONE)).toBe(true);
    const unknown = { ...findVehicle('club-bike'), available_from: 'chapter-9', available_until: 'chapter-9' };
    expect(isVehicleTakeable(unknown, CHAPTERS, 1)).toBe(true);
  });
});
