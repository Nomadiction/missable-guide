import type { GuideMark } from '../../bundle/bundleTypes';

// A guide is done and bookmarked by the fact or mission it stands for, so a mark made before the guide existed counts.
export const GUIDE_MARK_RECORDS = { fact: 'facts', mission: 'missions' } as const satisfies Record<
  GuideMark['kind'],
  string
>;
