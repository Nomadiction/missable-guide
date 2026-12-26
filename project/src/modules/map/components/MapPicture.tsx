import { useMemo } from 'react';

import type { Guide, Location } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { useProgress } from '../../../libs/progress/useProgress';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { partSharedSpots } from '../../../libs/tileMap/partSharedSpots';
import { TileMap } from '../../../libs/tileMap/TileMap';
import { selectDrawnLocations, type DrawnLocation } from '../../../libs/spoilers/selectDrawnLocations';
import { toMapPoint } from '../helpers/toMapPoint';
import type { MapRoute } from '../hooks/useMapRoute';
import type { PickedPoints } from '../hooks/usePickedPoints';
import { PickedCards } from './PickedCards';

export interface MapPictureProps {
  drawn: DrawnLocation[];
  // Every point of the level whatever the filters, so a layer with no spot here still opens on this place.
  framePoints: Location[];
  pickedPoints: PickedPoints;
  // The points to visit one after another. Empty without a route.
  route: MapRoute;
  guides: Guide[];
  settings: AppSettings;
  // Called once when the tiles cannot be loaded.
  onFail: () => void;
  // Leads to the points of the route that are not on the map. None while an answer to a search stands in their place.
  onShowOffMap: (() => void) | undefined;
}

// The gtadb tiles with the level's points. A tapped marker shows its card over the bottom of the map, and a tapped
// marker of points no zoom can part shows all of theirs.
export function MapPicture({
  drawn,
  framePoints,
  pickedPoints,
  route,
  guides,
  settings,
  onFail,
  onShowOffMap,
}: MapPictureProps) {
  const strings = useStrings();
  const { doneLocations } = useProgress();
  const mapPoints = useMemo(
    () => partSharedSpots(drawn.map((location) => toMapPoint(location, doneLocations))),
    [drawn, doneLocations],
  );
  const { picked, pickedIds, pick, pickAndFocus, panelRef } = pickedPoints;
  // Only through the points still to visit: the line shows the way left.
  const line = useMemo(() => route.stops.filter(({ id }) => !doneLocations.has(id)), [route, doneLocations]);
  return (
    <TileMap
      points={mapPoints}
      frame={selectDrawnLocations(framePoints, settings)}
      line={line}
      pickedIds={pickedIds}
      onPick={pick}
      onClearPick={() => pick([])}
      onFail={onFail}
      overlay={
        picked.length > 0 && (
          <PickedCards
            picked={picked}
            drawn={drawn}
            route={route}
            guides={guides}
            settings={settings}
            onPickNear={pickAndFocus}
            onShowOffMap={onShowOffMap}
          />
        )
      }
      overlayRef={panelRef}
      overlayTitle={strings.mapPickedTitle(picked.length)}
      closeLabel={strings.mapCloseCard}
    />
  );
}
