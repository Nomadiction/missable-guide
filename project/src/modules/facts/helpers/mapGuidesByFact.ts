import type { Guide } from '../../../libs/bundle/bundleTypes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { keepShown } from '../../../libs/spoilers/keepShown';

// The id of the guide that covers each fact, for the guides the player may read.
export function mapGuidesByFact(guides: Guide[], settings: AppSettings): Map<string, string> {
  return new Map(
    keepShown(guides, settings).flatMap((guide) => guide.covers.facts.map((factId) => [factId, guide.id] as const)),
  );
}
