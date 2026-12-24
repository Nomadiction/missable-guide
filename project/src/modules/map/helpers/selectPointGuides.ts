import type { Guide } from '../../../libs/bundle/bundleTypes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { keepShown } from '../../../libs/spoilers/keepShown';

// The guides that lead to each point, by the id of the point. A guide of a later chapter is not named yet.
export function selectPointGuides(guides: Guide[], settings: AppSettings): Map<string, Guide[]> {
  const guidesByPoint = new Map<string, Guide[]>();
  for (const guide of keepShown(guides, settings)) {
    const pointId = guide.where?.location;
    if (pointId) {
      guidesByPoint.set(pointId, [...(guidesByPoint.get(pointId) ?? []), guide]);
    }
  }
  return guidesByPoint;
}
