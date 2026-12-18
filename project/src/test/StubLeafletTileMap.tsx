import { useEffect } from 'react';

import type { LeafletTileMapProps } from '../libs/tileMap/tileMapTypes';

// Whether the stubbed map's tiles load; off, the map reports a failure at once, as offline.
export const stubTiles = { load: false };

// jsdom draws no tiles, so the stub lays each point out as a button the test can press.
export default function StubLeafletTileMap({
  points,
  frame,
  pickedId,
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
        <button key={point.id} type="button" aria-pressed={point.id === pickedId} onClick={() => onPick(point.id)}>
          {`${point.id} ${point.tone} ${point.x},${point.y}`}
        </button>
      ))}
      <button type="button" onClick={onClearPick}>
        sea
      </button>
      <p>{`frame ${frame.map((spot) => `${spot.x},${spot.y}`).join(' ')}`}</p>
    </div>
  );
}
