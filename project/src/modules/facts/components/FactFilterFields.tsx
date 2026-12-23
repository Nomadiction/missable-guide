import { useStrings } from '../../../libs/i18n/useStrings';
import { CheckboxField } from '../../../libs/kit/CheckboxField';
import { ToggleRow } from '../../../libs/kit/ToggleRow';
import type { FactFilters } from '../helpers/filterFacts';

export interface FactFilterFieldsProps {
  filters: FactFilters;
  // Before the story and after it there is no chapter to keep to, so that box is not offered.
  hasChapter: boolean;
  onChange: (filter: keyof FactFilters, on: boolean) => void;
}

export function FactFilterFields({ filters, hasChapter, onChange }: FactFilterFieldsProps) {
  const strings = useStrings();
  return (
    <ToggleRow label={strings.filters}>
      <CheckboxField
        label={strings.onlyMissable}
        checked={filters.onlyMissable}
        onChange={(on) => onChange('onlyMissable', on)}
      />
      {hasChapter && (
        <CheckboxField
          label={strings.onlyMyChapter}
          checked={filters.onlyMyChapter}
          onChange={(on) => onChange('onlyMyChapter', on)}
        />
      )}
    </ToggleRow>
  );
}
