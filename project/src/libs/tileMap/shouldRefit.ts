import type L from 'leaflet';

// After the first fit the view stays where the player left it while every point is still in sight, so a filter that
// only hides points does not zoom the map; a point beyond the edge frames the view again.
export function shouldRefit(view: L.LatLngBounds, spots: L.LatLng[]): boolean {
  return spots.some((spot) => !view.contains(spot));
}
