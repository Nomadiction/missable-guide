import type { Fact } from '../../../libs/bundle/bundleTypes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';

// Whether the fact stays closed until its own button is pressed: an ending, or a fact that names a hidden trophy.
export function opensByTap(fact: Fact, settings: AppSettings): boolean {
  const visibility = classifyFactVisibility(fact, settings);
  return visibility === 'ending' || (visibility === 'shown' && fact.names_hidden_trophy === true);
}
