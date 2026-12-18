import type { Ending } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { BulletList } from '../../../libs/kit/BulletList';
import { Section } from '../../../libs/kit/Section';

export interface EndingCardProps {
  ending: Ending;
}

// What an ending takes and how it ends.
export function EndingCard({ ending }: EndingCardProps) {
  const strings = useStrings();
  return (
    <>
      <Section title={strings.endingRequirementsTitle}>
        <BulletList
          label={strings.endingRequirementsOf(ending.title)}
          items={ending.requirements.map((requirement, index) => ({ id: `${index}`, text: requirement.text }))}
        />
      </Section>
      <Section title={strings.endingOutcomeTitle}>
        <p>{ending.outcome}</p>
      </Section>
    </>
  );
}
