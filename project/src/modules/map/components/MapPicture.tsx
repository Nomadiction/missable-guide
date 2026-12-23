import { useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { flushSync } from 'react-dom';

import type { Location } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import { HintText } from '../../../libs/kit/HintText';
import { LegendList } from '../../../libs/kit/LegendList';
import { useProgress } from '../../../libs/progress/useProgress';
import { SEARCH_PARAMS } from '../../../libs/routing/constants/routes';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { partSharedSpots } from '../../../libs/tileMap/partSharedSpots';
import { TileMap } from '../../../libs/tileMap/TileMap';
import { selectDrawnLocations } from '../helpers/selectDrawnLocations';
import { selectLegend } from '../helpers/selectLegend';
import { toMapPoint } from '../helpers/toMapPoint';
import { MapScheme } from './MapScheme';
import { PickedPoints } from './PickedPoints';

export interface MapPictureProps {
  // The points of the level on screen after the filters, those without a spot included, so the caption counts them.
  points: Location[];
  // Every point of the level whatever the filters, so a layer with no spot here still opens on this place.
  framePoints: Location[];
  settings: AppSettings;
  schemeFile: string | undefined;
  schemeHeight: number | undefined;
  attribution: string;
}

// The picture of a map level: the gtadb tiles with the level's points and what their icons mean, or the scheme of
// plates when the tiles cannot be loaded. A tapped marker shows its card over the bottom of the map,
// and a tapped marker of points no zoom can part shows all of theirs.
export function MapPicture({ points, framePoints, settings, schemeFile, schemeHeight, attribution }: MapPictureProps) {
  const strings = useStrings();
  const { doneLocations } = useProgress();
  const [tilesFailed, setTilesFailed] = useState(false);
  // A link to one point opens its card. An id that is not drawn here is let go below, as a filtered point is.
  const [searchParams] = useSearchParams();
  const [pickedIds, setPickedIds] = useState(() => searchParams.getAll(SEARCH_PARAMS.point));
  const overlayRef = useRef<HTMLElement>(null);
  // The map draws its markers again for a new list, so the lists change only with what they hold.
  const drawn = useMemo(() => selectDrawnLocations(points, settings), [points, settings]);
  const mapPoints = useMemo(
    () => partSharedSpots(drawn.map((location) => toMapPoint(location, doneLocations))),
    [drawn, doneLocations],
  );
  if (tilesFailed) {
    return schemeFile ? (
      <MapScheme fileName={schemeFile} caption={strings.mapAttribution(attribution)} height={schemeHeight} />
    ) : null;
  }
  const drawnIds = new Set(drawn.map(({ id }) => id));
  // A point a filter hides is let go, so its card does not come back on its own with the filter off.
  if (pickedIds.some((id) => !drawnIds.has(id))) {
    setPickedIds(pickedIds.filter((id) => drawnIds.has(id)));
  }
  const picked = drawn.filter(({ id }) => pickedIds.includes(id));
  const legend = selectLegend(drawn, strings.layerName);
  const pickNear = (id: string) => {
    // The pressed row goes with the old cards, so focus moves to the new ones once they are drawn.
    flushSync(() => setPickedIds([id]));
    overlayRef.current?.focus({ preventScroll: true });
  };
  return (
    <TileMap
      points={mapPoints}
      frame={selectDrawnLocations(framePoints, settings)}
      pickedIds={pickedIds}
      onPick={setPickedIds}
      onClearPick={() => setPickedIds([])}
      onFail={() => setTilesFailed(true)}
      caption={strings.mapTilesCaption(attribution, drawn.length, points.length)}
      overlay={
        picked.length > 0 && <PickedPoints picked={picked} drawn={drawn} settings={settings} onPickNear={pickNear} />
      }
      overlayRef={overlayRef}
      overlayTitle={strings.mapPickedTitle(picked.length)}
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
