// The gtadb tile grid the map is drawn on (scripts/fetch_map_tiles.py fetches it, tools/copyBundle.mjs serves it).

// Where a tile is served. gtadb names its files by level, row, column.
export const TILE_URL_TEMPLATE = 'tiles/day/{z}/{z},{y},{x}.jpg';
// Game metres per screen pixel at level 0, where gtadb's 32 768 m grid fits in 1024 px.
export const METRES_PER_PIXEL_AT_LEVEL_ZERO = 32;
// Half the edge of gtadb's grid in game metres, which is centred on the game's origin.
export const GRID_HALF_SIZE_M = 16384;
// Edge of the part of the grid gtadb draws, in game metres: three columns and four rows of level-0 tiles.
export const DRAWN_WIDTH_M = 3 * 256 * METRES_PER_PIXEL_AT_LEVEL_ZERO;
export const DRAWN_HEIGHT_M = 4 * 256 * METRES_PER_PIXEL_AT_LEVEL_ZERO;
// Sea that can come into view north and south of the drawn tiles, in game metres: room to keep the northernmost points
// below the controls over the map and to lift the Leonida Keys above the cards at its foot.
export const PAN_ROOM_M = 20480;
// The first and the last level fetched: 32 game metres per pixel and one.
export const MIN_NATIVE_ZOOM = 0;
export const MAX_NATIVE_ZOOM = 5;
// One step closer than the tiles go, drawn by scaling level 5 up.
export const MAX_ZOOM = MAX_NATIVE_ZOOM + 1;
// Two steps farther than level 0, so the whole state fits between the controls and the lists on a small phone too.
export const MIN_ZOOM = -2;
// Zoom steps a fitted view rounds to, fine enough for the state to fill a phone screen.
export const ZOOM_SNAP = 0.25;
// Closest zoom a fitted view opens at, so a single point shows a few kilometres around it and the player sees
// where it is. Level 2 is 8 game metres per pixel.
export const POINT_ZOOM = 2;
// Land of the state in game metres, west, south, east, north: the view a screen without points opens at.
export const STATE_BOUNDS_M = { west: -10300, south: -9200, east: 4100, north: 10600 };
// Failed tiles, with none loaded, after which the map gives way to the scheme: one failure can be a blip.
export const FAILED_TILES_BEFORE_FALLBACK = 3;
