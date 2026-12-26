import type { Guide } from '../../../libs/bundle/bundleTypes';

interface GuideMoment {
  isMissionPast: (missionId: string) => boolean;
  // A mission that ends the chapter: following a guide inside it now would cost the player the rest of the chapter.
  isMissionClosing: (missionId: string) => boolean;
  isStarted: boolean;
}

// Whether a guide can be followed right now. One done inside a mission or after one waits for it, unless the player has
// started the guide. In a closing mission it waits even then.
export function isGuideInReach(
  { when }: Pick<Guide, 'when'>,
  { isMissionPast, isMissionClosing, isStarted }: GuideMoment,
): boolean {
  const lastMissionId = when?.before ?? when?.during;
  if (lastMissionId !== undefined && isMissionPast(lastMissionId)) {
    return false;
  }
  if (when?.during !== undefined && isMissionClosing(when.during)) {
    return false;
  }
  const isWaiting = when?.during !== undefined || (when?.after !== undefined && !isMissionPast(when.after));
  return !isWaiting || isStarted;
}
