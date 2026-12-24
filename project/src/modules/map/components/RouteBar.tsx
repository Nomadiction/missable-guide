import { useStrings } from '../../../libs/i18n/useStrings';
import { Button } from '../../../libs/kit/Button';
import type { RouteStop } from '../helpers/findNextStop';

export interface RouteBarProps {
  stop: RouteStop;
  onNext: (locationId: string) => void;
}

// Under the card of a point on the route: which one it is and the way to the next.
export function RouteBar({ stop: { position, total, next }, onNext }: RouteBarProps) {
  const strings = useStrings();
  return (
    <div className="map-route-bar">
      <p className="map-route-position">{strings.mapRoutePosition(position, total)}</p>
      {next ? (
        <Button wide onClick={() => onNext(next.location.id)}>
          {strings.mapRouteNext(strings.distance(next.distanceM))}
        </Button>
      ) : (
        <p>{strings.mapRouteDone}</p>
      )}
    </div>
  );
}
