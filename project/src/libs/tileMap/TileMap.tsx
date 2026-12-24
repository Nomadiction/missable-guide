import { lazy, Suspense, useEffect, useEffectEvent, type ComponentType, type ReactNode, type RefObject } from 'react';

import { IconButton } from '../kit/IconButton';
import type { LeafletTileMapProps, TileMapBaseProps } from './tileMapTypes';
import { useDragToDismiss } from './useDragToDismiss';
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

export interface TileMapProps extends TileMapBaseProps {
  caption: string;
  // Laid over the bottom of the map, where the eye already is after a tap: the cards of the picked points.
  overlay: ReactNode;
  overlayRef: RefObject<HTMLElement | null>;
  // Names the overlay, and is shown above the cards of several points, where only the first ones fit.
  overlayTitle: string;
  closeLabel: string;
  // Under the map and over its caption: what the marker icons mean.
  legend: ReactNode;
}

// The map over the gtadb tiles with our points. The screen lists the same points as cards, so the picture is hidden
// from a screen reader, as the scheme is. The frame stays beside Leaflet, so the kit keeps no map library.
export function TileMap({ caption, overlay, overlayRef, overlayTitle, closeLabel, legend, ...mapProps }: TileMapProps) {
  const drag = useDragToDismiss(overlayRef, mapProps.onClearPick);
  return (
    <figure className="tile-map-figure">
      <div className="tile-map">
        <div className="tile-map-picture" aria-hidden="true">
          <Suspense fallback={null}>
            <LeafletTileMap {...mapProps} overlayRef={overlayRef} />
          </Suspense>
        </div>
        {/* It scrolls when several points share a spot, so the keyboard can reach it. A new pick starts at its top. */}
        {overlay && (
          <section
            key={mapProps.pickedIds.join(' ')}
            ref={overlayRef}
            className="tile-map-overlay"
            aria-label={overlayTitle}
            tabIndex={0}
          >
            {/* A finger pulls the panel down by this bar. The button does the same for a mouse and the keyboard. */}
            <div className="tile-map-overlay-bar" {...drag}>
              {mapProps.pickedIds.length > 1 && (
                <p className="tile-map-overlay-title" aria-hidden="true">
                  {overlayTitle}
                </p>
              )}
            </div>
            <div className="tile-map-overlay-close">
              <IconButton label={closeLabel} icon="close" onClick={mapProps.onClearPick} />
            </div>
            {overlay}
          </section>
        )}
      </div>
      {/* The icons explain a picture hidden from a screen reader, so they are hidden with it. */}
      {legend && (
        <div className="tile-map-legend" aria-hidden="true">
          {legend}
        </div>
      )}
      <figcaption className="kit-text-hint">{caption}</figcaption>
    </figure>
  );
}
