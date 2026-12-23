import type { Location } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Badge } from '../../../libs/kit/Badge';
import { BadgeList } from '../../../libs/kit/BadgeList';
import { Card } from '../../../libs/kit/Card';
import { CardList } from '../../../libs/kit/CardList';
import { DoneMarkToggle } from '../../../libs/progress/DoneMarkToggle';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';
import { GTADB_ANCHOR } from '../constants/mapPlaces';

export interface LocationListProps {
  label: string;
  locations: Location[];
  settings: AppSettings;
}

// Points of one place as cards with the words that find them in the game. A point of a later chapter keeps its
// place without its name, the same rule as a topic.
export function LocationList({ label, locations, settings }: LocationListProps) {
  const strings = useStrings();
  return (
    <CardList label={label}>
      {locations.map((location) =>
        classifyFactVisibility(location, settings) === 'shown' ? (
          <Card
            key={location.id}
            action={<DoneMarkToggle kind="locations" id={location.id} label={strings.doneNamed(location.title)} />}
          >
            <p>
              <strong>{location.title}</strong>
            </p>
            <p>{location.landmark_hint}</p>
            <BadgeList label={strings.recordTags}>
              <Badge text={strings.layerName(location.layer)} />
              {location.coord_source === GTADB_ANCHOR && <Badge text={strings.approximatePlace} />}
              {location.disputed && <Badge text={strings.disputed} tone="danger" />}
            </BadgeList>
          </Card>
        ) : (
          <Card key={location.id}>
            <p>{strings.lockedPoint(location.chapter_min)}</p>
          </Card>
        ),
      )}
    </CardList>
  );
}
