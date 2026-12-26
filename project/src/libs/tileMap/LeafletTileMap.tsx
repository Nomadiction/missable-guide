import 'leaflet/dist/leaflet.css';
import './leafletOverrides.css';
import L from 'leaflet';
import { useEffect, useEffectEvent, useRef } from 'react';

import { ICON_PATHS, ICON_VIEW_BOX } from '../kit/constants/icons';
import { prefersReducedMotion } from '../kit/prefersReducedMotion';
import { useHoldTelegramVerticalSwipes } from '../telegram/useHoldTelegramVerticalSwipes';
import { GROUP_SIZE_PX, MARKER_SIZE_PX } from './constants/markers';
import {
  DRAWN_HEIGHT_M,
  DRAWN_WIDTH_M,
  FAILED_TILES_BEFORE_FALLBACK,
  GRID_HALF_SIZE_M,
  MAX_NATIVE_ZOOM,
  MAX_ZOOM,
  MIN_NATIVE_ZOOM,
  METRES_PER_PIXEL_AT_LEVEL_ZERO,
  PAN_ROOM_M,
  MIN_ZOOM,
  POINT_ZOOM,
  STATE_BOUNDS_M,
  TILE_URL_TEMPLATE,
  ZOOM_SNAP,
} from './constants/tileGrid';
import { findGroupZoom } from './findGroupZoom';
import { findSoloZoom } from './findSoloZoom';
import { groupNearPoints, type PointGroup } from './groupNearPoints';
import { isGroupDone } from './isGroupDone';
import { limitFitPadding } from './limitFitPadding';
import { shouldRefit } from './shouldRefit';
import type { LeafletTileMapProps, TileMapSpot } from './tileMapTypes';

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
const PAN_BOUNDS = L.latLngBounds(
  [DRAWN_BOUNDS.getSouth() - PAN_ROOM_M, DRAWN_BOUNDS.getWest()],
  [DRAWN_BOUNDS.getNorth() + PAN_ROOM_M, DRAWN_BOUNDS.getEast()],
);
const STATE_BOUNDS = L.latLngBounds(
  [STATE_BOUNDS_M.south, STATE_BOUNDS_M.west],
  [STATE_BOUNDS_M.north, STATE_BOUNDS_M.east],
);
// Room kept around fitted points, in pixels, so a marker never sits on the edge.
const FIT_PADDING_PX = 32;

// The only module that knows Leaflet: the screen gives points in game metres and gets ids back.
export default function LeafletTileMap({
  points,
  frame,
  line,
  pickedIds,
  onPick,
  onClearPick,
  onFail,
  overlayRef,
}: LeafletTileMapProps) {
  const elementRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  // Whether the current map has had its first fit. A new map, as in a StrictMode remount, starts unfitted.
  const hasFittedRef = useRef(false);
  const fittedIdsRef = useRef<ReadonlySet<string>>(new Set());
  // Leaflet keeps the listeners it was given, so they read the screen's latest handlers through these.
  const pickPoints = useEffectEvent(onPick);
  const failTiles = useEffectEvent(onFail);
  const clearPick = useEffectEvent(onClearPick);
  // Points join and part as the zoom changes, so the markers are drawn again after every zoom.
  const drawMarkers = useEffectEvent(() => {
    const map = mapRef.current;
    const markers = markersRef.current;
    if (!map || !markers) {
      return;
    }
    markers.clearLayers();
    for (const group of groupNearPoints(points, map.getZoom())) {
      const isPicked = group.points.some(({ id }) => pickedIds.includes(id));
      const marker = buildMarker(group, isPicked);
      marker.on('click', () => {
        const zoom = findOpeningZoom(map, group);
        if (zoom === null) {
          pickPoints(group.points.map(({ id }) => id));
          return;
        }
        // The cards of the last pick would lie over the points that come into view.
        clearPick();
        const { topLeft, bottomRight } = readFitPadding(map);
        const openShift = bottomRight.subtract(topLeft).divideBy(2);
        const middle = map.project(boundPoints(group.points).getCenter(), zoom).add(openShift);
        map.setView(map.unproject(middle, zoom), zoom);
      });
      marker.addTo(markers);
    }
  });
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
    map.on('zoomend', () => drawMarkers());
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
    measureAgain(map);
    if (!hasFittedRef.current) {
      // A level without a drawn point still opens on its own place, framed by the spots of its other points. The first
      // view jumps there, since Leaflet drops the taps made while it moves.
      fitSpots(map, points.length > 0 ? points : frame, { animate: false });
      hasFittedRef.current = true;
    } else {
      const newPoints = points.filter(({ id }) => !fittedIdsRef.current.has(id));
      if (shouldRefit(map.getBounds(), points.map(toLatLng), newPoints.map(toLatLng))) {
        fitSpots(map, points, readPanMotion());
      }
    }
    fittedIdsRef.current = new Set(points.map(({ id }) => id));
    // The view may move when the set of points changes, never when a point is picked.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pointKey]);

  useEffect(() => drawMarkers(), [points, pickedIds]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !line || line.length < 2) {
      return undefined;
    }
    // Colour and dashes come from the styles, which know the theme.
    const way = L.polyline(line.map(toLatLng), { className: 'tile-map-line', interactive: false }).addTo(map);
    return () => {
      way.remove();
    };
  }, [line]);

  const pickedKey = pickedIds.join(' ');
  useEffect(() => {
    const map = mapRef.current;
    const picked = points.find(({ id }) => pickedIds.includes(id));
    if (!map || !picked) {
      return;
    }
    measureAgain(map);
    const mapHeight = map.getSize().y;
    const coveredHeight = mapHeight - (overlayRef.current?.offsetTop ?? mapHeight);
    const coveredTop = readCovered(map, 'top');
    // A point picked off the map, by a link or in a list, may be lost in a number, so the map comes closer to it.
    const soloZoom = pickedIds.length === 1 ? findSoloZoom(picked.id, points, map.getZoom()) : null;
    if (soloZoom !== null) {
      const coveredShift = L.point(0, (coveredHeight - coveredTop) / 2);
      map.setView(
        map.unproject(map.project(toLatLng(picked), soloZoom).add(coveredShift), soloZoom),
        soloZoom,
        readPanMotion(),
      );
      return;
    }
    map.panInside(toLatLng(picked), {
      paddingTopLeft: [GROUP_SIZE_PX, GROUP_SIZE_PX + coveredTop],
      paddingBottomRight: [GROUP_SIZE_PX + readCovered(map, 'right'), GROUP_SIZE_PX + coveredHeight],
      ...readPanMotion(),
    });
    // Moves once per pick, so a player who drags the map away afterwards is not pulled back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickedKey]);

  return <div ref={elementRef} className="tile-map-canvas" />;
}

function createMap(element: HTMLElement, onFail: () => void): L.Map {
  const map = L.map(element, {
    crs: GRID_CRS,
    minZoom: MIN_ZOOM,
    maxZoom: MAX_ZOOM,
    zoomSnap: ZOOM_SNAP,
    maxBounds: PAN_BOUNDS,
    maxBoundsViscosity: 1,
    attributionControl: false,
    zoomControl: false,
    keyboard: false,
    ...readLeafletMotion(),
  });
  // No tooltips: Leaflet writes them in English. The buttons need no name either, since the picture of the map is hidden
  // from screen readers and its places are told in the lists.
  L.control.zoom({ position: 'topright', zoomInTitle: '', zoomOutTitle: '' }).addTo(map);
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
  return prefersReducedMotion()
    ? { zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false, inertia: false }
    : {};
}

// A move of the view has no switch among the map's own options, so each move is told to jump.
function readPanMotion(): L.PanOptions {
  return prefersReducedMotion() ? { animate: false } : {};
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

// Leaflet keeps the size it first saw, while the map is as tall as the window, which Telegram grows and shrinks.
function measureAgain(map: L.Map): void {
  map.invalidateSize({ animate: false, pan: false });
}

function fitSpots(map: L.Map, spots: TileMapSpot[], motion: L.PanOptions): void {
  if (spots.length === 0) {
    map.fitBounds(STATE_BOUNDS, motion);
    return;
  }
  const { topLeft, bottomRight } = readFitPadding(map);
  map.fitBounds(boundPoints(spots), {
    paddingTopLeft: topLeft,
    paddingBottomRight: bottomRight,
    maxZoom: POINT_ZOOM,
    ...motion,
  });
}

// Room to leave around points, so that none of them ends up under what the screen lays over the map.
function readFitPadding(map: L.Map): { topLeft: L.Point; bottomRight: L.Point } {
  const [top, bottom] = limitFitPadding(
    map.getSize().y,
    FIT_PADDING_PX + readCovered(map, 'top'),
    FIT_PADDING_PX + readCovered(map, 'bottom'),
  );
  return {
    topLeft: L.point(FIT_PADDING_PX, top),
    bottomRight: L.point(FIT_PADDING_PX + readCovered(map, 'right'), bottom),
  };
}

// How much of the map's edge the screen covers with its own controls, as the screen's styles tell in pixels.
function readCovered(map: L.Map, edge: 'top' | 'right' | 'bottom'): number {
  return Number.parseFloat(getComputedStyle(map.getContainer()).getPropertyValue(`--map-cover-${edge}`)) || 0;
}

function boundPoints(spots: TileMapSpot[]): L.LatLngBounds {
  return L.latLngBounds(spots.map(toLatLng));
}

// Zoom a tap on the marker moves to, or null when the tap shows cards: of a lone point, or of points no zoom parts.
function findOpeningZoom(map: L.Map, { points }: PointGroup): number | null {
  if (points.length === 1) {
    return null;
  }
  const { topLeft, bottomRight } = readFitPadding(map);
  const fitZoom = map.getBoundsZoom(boundPoints(points), false, topLeft.add(bottomRight));
  return findGroupZoom(points, map.getZoom(), fitZoom);
}

function buildMarker(group: PointGroup, isPicked: boolean): L.Marker {
  const size = group.points.length > 1 ? GROUP_SIZE_PX : MARKER_SIZE_PX;
  const icon = L.divIcon({
    className: 'tile-map-marker',
    html: buildMarkerMarkup(group, isPicked),
    iconSize: [size, size],
  });
  return L.marker(toLatLng(group), { icon, keyboard: false, zIndexOffset: isPicked ? 1000 : 0 });
}

// Leaflet takes markup, so the kit's Icon component cannot draw here.
function buildMarkerMarkup({ points }: PointGroup, isPicked: boolean): string {
  const picked = isPicked ? ' data-picked' : '';
  const done = isGroupDone(points) ? ' data-done' : '';
  const [point] = points;
  if (points.length > 1 || !point) {
    return `<span class="tile-map-group"${picked}${done}>${points.length}</span>`;
  }
  const icon = `<svg class="kit-icon" viewBox="${ICON_VIEW_BOX}"><path d="${ICON_PATHS[point.icon]}"/></svg>`;
  return `<span class="tile-map-dot" data-tone="${point.tone}"${picked}${done}>${icon}</span>`;
}

function toLatLng(spot: TileMapSpot): L.LatLng {
  return L.latLng(spot.y, spot.x);
}
