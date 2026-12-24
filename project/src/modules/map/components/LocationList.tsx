import { useMemo } from 'react';

import type { Guide, Location } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { Card } from '../../../libs/kit/Card';
import { CardList } from '../../../libs/kit/CardList';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { classifyFactVisibility } from '../../../libs/spoilers/classifyFactVisibility';
import { selectPointGuides } from '../helpers/selectPointGuides';
import { PointCard, type PointCardProps } from './PointCard';

export interface LocationListProps {
  label: string;
  locations: Location[];
  // Every guide, for the cards to name those that lead to their points.
  guides: Guide[];
  settings: AppSettings;
  // How the card of a point leads to it on the map, or nothing for a point the map cannot show.
  leadToMap?: (location: Location) => PointCardProps['onMap'];
}

// Points of one place as cards with the words that find them in the game. A point of a later chapter keeps its
// place without its name, the same rule as a topic.
export function LocationList({ label, locations, guides, settings, leadToMap }: LocationListProps) {
  const strings = useStrings();
  const guidesByPoint = useMemo(() => selectPointGuides(guides, settings), [guides, settings]);
  return (
    <CardList label={label}>
      {locations.map((location) =>
        classifyFactVisibility(location, settings) === 'shown' ? (
          <PointCard
            key={location.id}
            location={location}
            guides={guidesByPoint.get(location.id) ?? []}
            tick="round"
            onMap={leadToMap?.(location)}
          />
        ) : (
          <Card key={location.id}>
            <p>{strings.lockedPoint(location.chapter_min)}</p>
          </Card>
        ),
      )}
    </CardList>
  );
}
