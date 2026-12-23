import type L from 'leaflet';

// After the first fit the view stays where the player left it, so a filter or a tick that only takes points away does
// not zoom the map. It moves for a new point beyond its edge, and when none of the points is left in sight.
export function shouldRefit(view: L.LatLngBounds, spots: L.LatLng[], newSpots: L.LatLng[]): boolean {
  const isOutside = (spot: L.LatLng) => !view.contains(spot);
  return newSpots.some(isOutside) || (spots.length > 0 && spots.every(isOutside));
}
