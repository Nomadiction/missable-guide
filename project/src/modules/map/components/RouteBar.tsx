import { useRef } from 'react';

import { useStrings } from '../../../libs/i18n/useStrings';
import { Button } from '../../../libs/kit/Button';
import { TextButton } from '../../../libs/kit/TextButton';
import type { RouteStop } from '../helpers/findNextStop';
import { useMeasuredRouteBar } from '../hooks/useMeasuredRouteBar';

export interface RouteBarProps {
  stop: RouteStop;
  // Points of the collection the map cannot lead to and the player has not ticked.
  offMapCount: number;
  onNext: (locationId: string) => void;
  // None when there is nowhere to lead.
  onShowOffMap: (() => void) | undefined;
}

// Under the card of a point on the route: which one it is, the way to the next, and how many the route leaves out.
export function RouteBar({ stop: { position, total, next }, offMapCount, onNext, onShowOffMap }: RouteBarProps) {
  const strings = useStrings();
  const barRef = useRef<HTMLDivElement>(null);
  useMeasuredRouteBar(barRef);
  return (
    <div ref={barRef} className="map-route-bar">
      <div className="map-route-head">
        <p className="map-route-position">{strings.mapRoutePosition(position, total)}</p>
        {onShowOffMap && offMapCount > 0 && (
          <TextButton onClick={onShowOffMap}>{strings.mapRouteOffMap(offMapCount)}</TextButton>
        )}
      </div>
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
