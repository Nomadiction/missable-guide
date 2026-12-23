import { useStrings } from '../../../libs/i18n/useStrings';
import { ButtonRow } from '../../../libs/kit/ButtonRow';
import { Card } from '../../../libs/kit/Card';
import { Disclosure } from '../../../libs/kit/Disclosure';
import { RowList } from '../../../libs/kit/RowList';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { findNearestPoints } from '../helpers/findNearestPoints';
import type { DrawnLocation } from '../helpers/selectDrawnLocations';
import { LocationList } from './LocationList';

export interface PickedPointsProps {
  picked: DrawnLocation[];
  // Every point on the map now, the picked ones included.
  drawn: DrawnLocation[];
  settings: AppSettings;
  onPickNear: (id: string) => void;
}

// The cards of the tapped points, and under a lone one what else is close, so one trip takes in several.
export function PickedPoints({ picked, drawn, settings, onPickNear }: PickedPointsProps) {
  const strings = useStrings();
  const [first] = picked;
  const near = first && picked.length === 1 ? findNearestPoints(first, drawn) : [];
  return (
    <>
      <LocationList label={strings.mapPickedTitle(picked.length)} locations={picked} settings={settings} />
      {near.length > 0 && (
        <Card>
          <Disclosure label={strings.mapNearTitle}>
            <RowList label={strings.mapNearTitle}>
              {near.map(({ location, distanceM }) => (
                <ButtonRow
                  key={location.id}
                  title={location.title}
                  meta={strings.distance(distanceM)}
                  onClick={() => onPickNear(location.id)}
                />
              ))}
            </RowList>
          </Disclosure>
        </Card>
      )}
    </>
  );
}
