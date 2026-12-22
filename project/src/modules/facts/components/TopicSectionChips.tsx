import type { TopicSection } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { ChoiceGroup } from '../../../libs/kit/ChoiceGroup';

// Value of the chip that stands for the whole topic. A section id is never empty, so it cannot collide.
const ALL_SECTIONS = '';

export interface TopicSectionChipsProps {
  sections: TopicSection[];
  pickedId: string | null;
  // Null is the whole topic.
  onPick: (sectionId: string | null) => void;
}

export function TopicSectionChips({ sections, pickedId, onPick }: TopicSectionChipsProps) {
  const strings = useStrings();
  return (
    <ChoiceGroup
      legend={strings.topicSectionLegend}
      choices={[
        { value: ALL_SECTIONS, label: strings.allSections },
        ...sections.map((section) => ({ value: section.id, label: section.title })),
      ]}
      value={pickedId ?? ALL_SECTIONS}
      onChange={(next) => onPick(next === ALL_SECTIONS ? null : next)}
      look="chips"
    />
  );
}
