import { lazy, Suspense, useEffect, useEffectEvent, type ComponentType, type ReactNode } from 'react';

import type { LeafletTileMapProps } from './tileMapTypes';
import './tileMap.css';

// Leaflet and its styles load only with the first map, so the other screens do not wait for them. Offline the file
// may never have been kept: the screen then falls back to its scheme instead of breaking, until the next launch.
const LeafletTileMap = lazy((): Promise<{ default: ComponentType<LeafletTileMapProps> }> =>
  import('./LeafletTileMap').catch(() => ({ default: UnloadedTileMap })),
);

function UnloadedTileMap({ onFail }: LeafletTileMapProps) {
  const fail = useEffectEvent(onFail);
  useEffect(() => fail(), []);
  return null;
}

export interface TileMapProps extends LeafletTileMapProps {
  caption: string;
  // Laid over the bottom of the map, where the eye already is after a tap: the card of the picked point.
  overlay: ReactNode;
  // Under the map and over its caption: what the marker colours mean.
  legend: ReactNode;
}

// The map over the gtadb tiles with our points. The screen lists the same points as cards, so the picture is hidden
// from a screen reader, as the scheme is. Its frame stays beside Leaflet, which it only ever wraps, so the kit keeps
// no map library; KitScreen lists its tokens.
export function TileMap({ caption, overlay, legend, ...mapProps }: TileMapProps) {
  return (
    <figure className="tile-map-figure">
      <div className="tile-map">
        <div className="tile-map-picture" aria-hidden="true">
          <Suspense fallback={null}>
            <LeafletTileMap {...mapProps} />
          </Suspense>
        </div>
        {overlay && <div className="tile-map-overlay">{overlay}</div>}
      </div>
      {/* The colours explain a picture hidden from a screen reader, so they are hidden with it. */}
      {legend && <div aria-hidden="true">{legend}</div>}
      <figcaption className="kit-text-hint">{caption}</figcaption>
    </figure>
  );
}
