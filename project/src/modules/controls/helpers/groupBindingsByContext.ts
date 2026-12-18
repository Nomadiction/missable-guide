import type { ControlBinding } from '../../../libs/bundle/bundleTypes';
import { CONTROL_CONTEXTS } from '../../../libs/bundle/constants/controlVocabulary';
import { isControlContext } from '../../../libs/bundle/isControlContext';
import type { Strings } from '../../../libs/i18n/constants/strings';

export interface BindingGroup {
  key: string;
  title: string;
  bindings: ControlBinding[];
}

const OTHER_GROUP = 'other';

// Known contexts in the order a player meets them, then any context a newer bundle added under one title. Empty
// groups are left out.
export function groupBindingsByContext(bindings: ControlBinding[], strings: Strings): BindingGroup[] {
  const known = CONTROL_CONTEXTS.map((context) => ({
    key: context,
    title: strings.controlContexts[context],
    bindings: bindings.filter((binding) => binding.context === context),
  }));
  const other = {
    key: OTHER_GROUP,
    title: strings.otherControls,
    bindings: bindings.filter((binding) => !isControlContext(binding.context)),
  };
  return [...known, other].filter((group) => group.bindings.length > 0);
}
