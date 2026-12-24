import { useEffect } from 'react';

import type { LeafletTileMapProps } from '../libs/tileMap/tileMapTypes';

// Whether the stubbed map's tiles load. When off, the map reports a failure at once, as offline.
export const stubTiles = { load: false };

// jsdom draws no tiles, so the stub lays each point out as a button the test can press.
export default function StubLeafletTileMap({
  points,
  frame,
  line,
  pickedIds,
  onPick,
  onClearPick,
  onFail,
}: LeafletTileMapProps) {
  useEffect(() => {
    if (!stubTiles.load) {
      onFail();
    }
  }, [onFail]);
  return (
    <div>
      {points.map((point) => (
        <button
          key={point.id}
          type="button"
          aria-pressed={pickedIds.includes(point.id)}
          onClick={() => onPick([point.id])}
        >
          {`${point.id} ${point.tone} ${point.x},${point.y}`}
        </button>
      ))}
      <button type="button" onClick={() => onPick(points.map(({ id }) => id))}>
        group
      </button>
      <button type="button" onClick={onClearPick}>
        sea
      </button>
      <p>{`line ${(line ?? []).map((spot) => spot.y).join(' ')}`}</p>
      <p>{`frame ${frame.map((spot) => `${spot.x},${spot.y}`).join(' ')}`}</p>
    </div>
  );
}
