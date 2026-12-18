import { useState } from 'react';

import type { Location } from '../../../libs/bundle/bundleTypes';
import { useStrings } from '../../../libs/i18n/useStrings';
import type { AppSettings } from '../../../libs/settings/settingsTypes';
import { TileMap } from '../../../libs/tileMap/TileMap';
import { selectDrawnPoints } from '../helpers/selectDrawnPoints';
import { LocationList } from './LocationList';
import { MapScheme } from './MapScheme';

export interface MapPictureProps {
  // The points of the level on screen, those without a spot included, so the caption can count what is left out.
  points: Location[];
  settings: AppSettings;
  schemeFile: string | undefined;
  schemeHeight: number | undefined;
  attribution: string;
}

// The picture of a map level: the gtadb tiles with the level's points, or its scheme of plates when no point there
// has a spot or the tiles cannot be loaded. A tapped marker shows its card over the bottom of the map.
export function MapPicture({ points, settings, schemeFile, schemeHeight, attribution }: MapPictureProps) {
  const strings = useStrings();
  const [tilesFailed, setTilesFailed] = useState(false);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const drawnPoints = selectDrawnPoints(points, settings);
  const picked = drawnPoints.some(({ id }) => id === pickedId)
    ? points.find((location) => location.id === pickedId)
    : undefined;
  if (drawnPoints.length > 0 && !tilesFailed) {
    return (
      <TileMap
        points={drawnPoints}
        pickedId={picked?.id ?? null}
        onPick={setPickedId}
        onClearPick={() => setPickedId(null)}
        onFail={() => setTilesFailed(true)}
        caption={strings.mapTilesCaption(attribution, drawnPoints.length, points.length)}
        overlay={picked && <LocationList label={strings.mapPickedTitle} locations={[picked]} settings={settings} />}
      />
    );
  }
  if (!schemeFile) {
    return null;
  }
  return <MapScheme fileName={schemeFile} caption={strings.mapAttribution(attribution)} height={schemeHeight} />;
}
