import type { Topic } from '../../../libs/bundle/bundleTypes';
import type { Strings } from '../../../libs/i18n/constants/strings';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';

// The title a player may see: a topic closed by spoilers is named by what it is, not by what it says.
export function nameTopic(topic: Topic, settings: AppSettings, strings: Strings): string {
  const visibility = classifyFactVisibility(topic, settings);
  if (visibility === 'shown') {
    return topic.title;
  }
  return visibility === 'ending' ? strings.endingTopicTitle : strings.lockedTopicTitle;
}
