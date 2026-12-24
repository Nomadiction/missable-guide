import { useMemo } from 'react';

import type { Guide, Location } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { HintText } from '../../../libs/kit/HintText';
import { LegendList } from '../../../libs/kit/LegendList';
import { useProgress } from '../../../libs/progress/useProgress';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { partSharedSpots } from '../../../libs/tileMap/partSharedSpots';
import { TileMap } from '../../../libs/tileMap/TileMap';
import { selectDrawnLocations, type DrawnLocation } from '../../../libs/spoilers/selectDrawnLocations';
import { selectLegend } from '../helpers/selectLegend';
import { toMapPoint } from '../helpers/toMapPoint';
import type { PickedPoints } from '../hooks/usePickedPoints';
import { PickedCards } from './PickedCards';

export interface MapPictureProps {
  drawn: DrawnLocation[];
  // How many points the level has after the filters, those without a spot included.
  pointCount: number;
  // Every point of the level whatever the filters, so a layer with no spot here still opens on this place.
  framePoints: Location[];
  pickedPoints: PickedPoints;
  // The points to visit one after another. Empty without a route.
  route: DrawnLocation[];
  guides: Guide[];
  settings: AppSettings;
  attribution: string;
  // Called once when the tiles cannot be loaded.
  onFail: () => void;
}

// The gtadb tiles with the level's points and what their icons mean. A tapped marker shows its card over the bottom of
// the map, and a tapped marker of points no zoom can part shows all of theirs.
export function MapPicture({
  drawn,
  pointCount,
  framePoints,
  pickedPoints,
  route,
  guides,
  settings,
  attribution,
  onFail,
}: MapPictureProps) {
  const strings = useStrings();
  const { doneLocations } = useProgress();
  const mapPoints = useMemo(
    () => partSharedSpots(drawn.map((location) => toMapPoint(location, doneLocations))),
    [drawn, doneLocations],
  );
  const { picked, pickedIds, pick, pickAndFocus, panelRef } = pickedPoints;
  // Only through the points still to visit: the line shows the way left.
  const line = useMemo(() => route.filter(({ id }) => !doneLocations.has(id)), [route, doneLocations]);
  const legend = selectLegend(drawn, strings.layerName);
  return (
    <TileMap
      points={mapPoints}
      frame={selectDrawnLocations(framePoints, settings)}
      line={line}
      pickedIds={pickedIds}
      onPick={pick}
      onClearPick={() => pick([])}
      onFail={onFail}
      caption={strings.mapTilesCaption(attribution, drawn.length, pointCount)}
      overlay={
        picked.length > 0 && (
          <PickedCards
            picked={picked}
            drawn={drawn}
            route={route}
            guides={guides}
            settings={settings}
            onPickNear={pickAndFocus}
          />
        )
      }
      overlayRef={panelRef}
      overlayTitle={strings.mapPickedTitle(picked.length)}
      closeLabel={strings.mapCloseCard}
      legend={
        legend.length > 0 && (
          <>
            <LegendList label={strings.mapLegendTitle} entries={legend} />
            {drawn.length > 1 && <HintText>{strings.mapGroupHint}</HintText>}
          </>
        )
      }
    />
  );
}
