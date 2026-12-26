// Edge of a point's marker and of a group's in screen pixels. Their looks are in leafletOverrides.css.
export const MARKER_SIZE_PX = 28;
export const GROUP_SIZE_PX = 34;
// Markers closer than this on the screen join one group, so no marker covers another.
export const GROUP_GAP_PX = GROUP_SIZE_PX;
// How far apart points recorded at one spot are drawn, in game metres. A little over GROUP_GAP_PX, as a pixel is a
// metre at the last level with tiles, so their markers part there.
export const SHARED_SPOT_GAP_M = 36;
// The least the points get between the controls that cover the map when the view is fitted to them.
export const MIN_FIT_ROOM_PX = 48;
