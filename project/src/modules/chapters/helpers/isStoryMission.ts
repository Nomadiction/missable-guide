import type { Mission } from '../../../libs/bundle/bundleTypes';

// Whether the story runs through the mission, unlike a side chain, which may take several chapters to finish.
export function isStoryMission({ type }: Pick<Mission, 'type'>): boolean {
  return type === 'main' || type === 'heist';
}
