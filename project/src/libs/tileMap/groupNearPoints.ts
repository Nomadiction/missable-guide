import { GROUP_GAP_PX } from './constants/markers';
import { METRES_PER_PIXEL_AT_LEVEL_ZERO } from './constants/tileGrid';
import type { TileMapPoint, TileMapSpot } from './tileMapTypes';

// Points one marker stands for, and the middle of them, where that marker is drawn. A lone point is a group of one.
export interface PointGroup extends TileMapSpot {
  points: TileMapPoint[];
}

// Joins the points whose markers would touch at this zoom: the nearest two groups first, until all stand apart.
export function groupNearPoints(points: TileMapPoint[], zoom: number): PointGroup[] {
  const gapMetres = (GROUP_GAP_PX * METRES_PER_PIXEL_AT_LEVEL_ZERO) / 2 ** zoom;
  let groups = points.map((point) => placeGroup([point]));
  for (let pair = findNearestPair(groups, gapMetres); pair; pair = findNearestPair(groups, gapMetres)) {
    const [first, second] = pair;
    const joined = placeGroup([...first.points, ...second.points]);
    groups = groups.filter((group) => group !== second).map((group) => (group === first ? joined : group));
  }
  return groups;
}

function placeGroup(points: TileMapPoint[]): PointGroup {
  return {
    points,
    x: points.reduce((total, point) => total + point.x, 0) / points.length,
    y: points.reduce((total, point) => total + point.y, 0) / points.length,
  };
}

function findNearestPair(groups: PointGroup[], gapMetres: number): [PointGroup, PointGroup] | null {
  let nearest: [PointGroup, PointGroup] | null = null;
  let nearestMetres = gapMetres;
  groups.forEach((first, index) => {
    for (const second of groups.slice(index + 1)) {
      const metres = Math.hypot(first.x - second.x, first.y - second.y);
      if (metres < nearestMetres) {
        nearest = [first, second];
        nearestMetres = metres;
      }
    }
  });
  return nearest;
}
