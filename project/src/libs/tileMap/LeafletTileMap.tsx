import 'leaflet/dist/leaflet.css';
import './leafletOverrides.css';
import L from 'leaflet';
import { useEffect, useEffectEvent, useRef } from 'react';

import { useHoldTelegramVerticalSwipes } from '../telegram/useHoldTelegramVerticalSwipes';
import {
  DRAWN_HEIGHT_M,
  DRAWN_WIDTH_M,
  FAILED_TILES_BEFORE_FALLBACK,
  GRID_HALF_SIZE_M,
  MAX_NATIVE_ZOOM,
  MAX_ZOOM,
  MIN_NATIVE_ZOOM,
  METRES_PER_PIXEL_AT_LEVEL_ZERO,
  MIN_ZOOM,
  POINT_ZOOM,
  STATE_BOUNDS_M,
  TILE_URL_TEMPLATE,
  ZOOM_SNAP,
} from './constants/tileGrid';
import { shouldRefit } from './shouldRefit';
import type { LeafletTileMapProps, TileMapPoint, TileMapSpot } from './tileMapTypes';

// Game metres to level-0 pixels: x grows east, y grows north while screen rows grow down.
const GRID_CRS: L.CRS = L.Util.extend({}, L.CRS.Simple, {
  transformation: new L.Transformation(
    1 / METRES_PER_PIXEL_AT_LEVEL_ZERO,
    GRID_HALF_SIZE_M / METRES_PER_PIXEL_AT_LEVEL_ZERO,
    -1 / METRES_PER_PIXEL_AT_LEVEL_ZERO,
    GRID_HALF_SIZE_M / METRES_PER_PIXEL_AT_LEVEL_ZERO,
  ),
});
// The tiles gtadb draws: a request outside them would only fetch a missing file.
const DRAWN_BOUNDS = L.latLngBounds(
  [GRID_HALF_SIZE_M - DRAWN_HEIGHT_M, -GRID_HALF_SIZE_M],
  [GRID_HALF_SIZE_M, DRAWN_WIDTH_M - GRID_HALF_SIZE_M],
);
const STATE_BOUNDS = L.latLngBounds(
  [STATE_BOUNDS_M.south, STATE_BOUNDS_M.west],
  [STATE_BOUNDS_M.north, STATE_BOUNDS_M.east],
);
// Room kept around fitted points, in pixels, so a marker never sits on the edge.
const FIT_PADDING_PX = 32;
// Edge of a marker in pixels; its look is in leafletOverrides.css.
const MARKER_SIZE_PX = 28;

// The only module that knows Leaflet: the screen gives points in game metres and gets ids back.
export default function LeafletTileMap({ points, frame, pickedId, onPick, onClearPick, onFail }: LeafletTileMapProps) {
  const elementRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  // Whether the current map has had its first fit; a new map, as in a StrictMode remount, starts unfitted.
  const hasFittedRef = useRef(false);
  // Leaflet keeps the listeners it was given, so they read the screen's latest handlers through these.
  const pickPoint = useEffectEvent(onPick);
  const failTiles = useEffectEvent(onFail);
  const clearPick = useEffectEvent(onClearPick);
  useHoldTelegramVerticalSwipes();

  useEffect(() => {
    const element = elementRef.current;
    if (!element) {
      return undefined;
    }
    const map = createMap(element, () => failTiles());
    map.on('click', () => clearPick());
    mapRef.current = map;
    hasFittedRef.current = false;
    markersRef.current = L.layerGroup().addTo(map);
    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = null;
    };
  }, []);

  const pointKey = points.map((point) => point.id).join(' ');
  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }
    if (!hasFittedRef.current) {
      // A level without a drawn point still opens on its own place, framed by the spots of its other points.
      fitSpots(map, points.length > 0 ? points : frame);
      hasFittedRef.current = true;
    } else if (shouldRefit(map.getBounds(), points.map(toLatLng))) {
      fitSpots(map, points);
    }
    // The view may move when the set of points changes, never when a point is picked.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pointKey]);

  useEffect(() => {
    const markers = markersRef.current;
    if (!markers) {
      return;
    }
    markers.clearLayers();
    for (const point of points) {
      buildMarker(point, point.id === pickedId, (id) => pickPoint(id)).addTo(markers);
    }
  }, [points, pickedId]);

  return <div ref={elementRef} className="tile-map-canvas" />;
}

function createMap(element: HTMLElement, onFail: () => void): L.Map {
  const map = L.map(element, {
    crs: GRID_CRS,
    minZoom: MIN_ZOOM,
    maxZoom: MAX_ZOOM,
    zoomSnap: ZOOM_SNAP,
    maxBounds: DRAWN_BOUNDS,
    maxBoundsViscosity: 1,
    attributionControl: false,
    keyboard: false,
    ...readLeafletMotion(),
  });
  const tiles = L.tileLayer(TILE_URL_TEMPLATE, {
    bounds: DRAWN_BOUNDS,
    minNativeZoom: MIN_NATIVE_ZOOM,
    maxNativeZoom: MAX_NATIVE_ZOOM,
    minZoom: MIN_ZOOM,
    maxZoom: MAX_ZOOM,
  });
  watchTileFailures(tiles, onFail);
  tiles.addTo(map);
  map.fitBounds(STATE_BOUNDS);
  leaveTabOrder(element);
  return map;
}

// The picture is hidden from a screen reader, so its zoom links leave the tab order too: a hidden control that takes
// focus would be announced as nothing. The cards under the map carry the same points for the keyboard.
function leaveTabOrder(element: HTMLElement): void {
  element.querySelectorAll('a').forEach((link) => {
    link.tabIndex = -1;
  });
}

// Leaflet animates zoom, tiles, markers and the glide after a drag on its own, so a player who asked the system for
// less motion gets those turned off here as the tokens turn off the app's own.
function readLeafletMotion(): Partial<L.MapOptions> {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return still ? { zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false, inertia: false } : {};
}

function watchTileFailures(tiles: L.TileLayer, onFail: () => void): void {
  let loaded = 0;
  let failed = 0;
  tiles.on('tileload', () => {
    loaded += 1;
  });
  tiles.on('tileerror', () => {
    failed += 1;
    if (loaded === 0 && failed === FAILED_TILES_BEFORE_FALLBACK) {
      onFail();
    }
  });
}

function fitSpots(map: L.Map, spots: TileMapSpot[]): void {
  if (spots.length === 0) {
    map.fitBounds(STATE_BOUNDS);
    return;
  }
  const bounds = L.latLngBounds(spots.map(toLatLng));
  map.fitBounds(bounds, { padding: [FIT_PADDING_PX, FIT_PADDING_PX], maxZoom: POINT_ZOOM });
}

function buildMarker(point: TileMapPoint, isPicked: boolean, onPick: (id: string) => void): L.Marker {
  const icon = L.divIcon({
    className: 'tile-map-marker',
    html: `<span class="tile-map-dot" data-tone="${point.tone}"${isPicked ? ' data-picked' : ''}></span>`,
    iconSize: [MARKER_SIZE_PX, MARKER_SIZE_PX],
  });
  const marker = L.marker(toLatLng(point), { icon, keyboard: false, zIndexOffset: isPicked ? 1000 : 0 });
  marker.on('click', () => onPick(point.id));
  return marker;
}

function toLatLng(spot: TileMapSpot): L.LatLng {
  return L.latLng(spot.y, spot.x);
}
