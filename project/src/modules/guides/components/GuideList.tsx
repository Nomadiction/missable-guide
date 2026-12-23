import type { Guide, Mission } from '../../../libs/bundle/bundleTypes';
import { CardList } from '../../../libs/kit/CardList';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { findDueMission } from '../helpers/findDueMission';
import { GuideCard } from './GuideCard';

export interface GuideListProps {
  label: string;
  // Only guides the player may read: a closed one stays behind the stubs of the facts it covers.
  guides: Guide[];
  missions: Mission[];
  settings: AppSettings;
}

export function GuideList({ label, guides, missions, settings }: GuideListProps) {
  return (
    <CardList label={label}>
      {guides.map((guide) => (
        <GuideCard key={guide.id} guide={guide} dueTitle={findDueMission(guide, missions, settings)?.title} />
      ))}
    </CardList>
  );
}
