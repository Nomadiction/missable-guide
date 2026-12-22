import type { Tip } from '../bundle/bundleTypes';
import type { AppSettings } from '../settings/settingsTypes';
import { classifyFactVisibility } from './classifyFactVisibility';

// The tips of the given topics the player may read, the most urgent first.
export function selectShownTips(tips: Tip[], topicIds: ReadonlySet<string>, settings: AppSettings): Tip[] {
  return (
    tips
      // A tip is judged by its own level, so a tip that spoils nothing shows even under an ending topic.
      .filter((tip) => topicIds.has(tip.topic) && classifyFactVisibility(tip, settings) === 'shown')
      .sort((first, second) => first.priority - second.priority)
  );
}
