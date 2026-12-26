import type { Guide } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { ButtonRow } from '../../../libs/kit/ButtonRow';
import { Card } from '../../../libs/kit/Card';
import { CardList } from '../../../libs/kit/CardList';
import { Disclosure } from '../../../libs/kit/Disclosure';
import { RowList } from '../../../libs/kit/RowList';
import { useProgress } from '../../../libs/progress/useProgress';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { findNextStop } from '../helpers/findNextStop';
import { findNearestPoints } from '../helpers/findNearestPoints';
import type { DrawnLocation } from '../../../libs/spoilers/selectDrawnLocations';
import { selectPointGuides } from '../helpers/selectPointGuides';
import type { MapRoute } from '../hooks/useMapRoute';
import { LocationList } from './LocationList';
import { PointCard } from './PointCard';
import { RouteBar } from './RouteBar';

export interface PickedCardsProps {
  picked: DrawnLocation[];
  // Every point on the map now, the picked ones included.
  drawn: DrawnLocation[];
  route: MapRoute;
  guides: Guide[];
  settings: AppSettings;
  onPickNear: (id: string) => void;
  onShowOffMap: (() => void) | undefined;
}

// The cards of the tapped points, and under a lone one what else is close, so one trip takes in several.
export function PickedCards({ picked, drawn, route, guides, settings, onPickNear, onShowOffMap }: PickedCardsProps) {
  const strings = useStrings();
  const { doneLocations } = useProgress();
  const [first] = picked;
  const label = strings.mapPickedTitle(picked.length);
  if (!first || picked.length > 1) {
    return <LocationList label={label} locations={picked} guides={guides} settings={settings} />;
  }
  const stop = findNextStop(route.stops, first.id, doneLocations);
  const near = findNearestPoints(first, drawn);
  const pointGuides = selectPointGuides(guides, settings).get(first.id) ?? [];
  return (
    <>
      <CardList label={label}>
        <PointCard location={first} guides={pointGuides} tick="worded" />
      </CardList>
      {stop && (
        <RouteBar
          stop={stop}
          offMapCount={route.offMap.filter(({ id }) => !doneLocations.has(id)).length}
          onNext={onPickNear}
          onShowOffMap={onShowOffMap}
        />
      )}
      {!stop && near.length > 0 && (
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
