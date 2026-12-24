import { render, waitFor } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { TileMap } from './TileMap';

// The Leaflet file fails to arrive, as offline when it was never kept.
vi.mock('./LeafletTileMap', () => {
  throw new Error('chunk not loaded');
});

describe('tile map', () => {
  it('reports a failure instead of breaking the screen when Leaflet does not load', async () => {
    const onFail = vi.fn();
    render(
      <TileMap
        points={[]}
        frame={[]}
        legend={null}
        pickedIds={[]}
        onPick={vi.fn()}
        onClearPick={vi.fn()}
        onFail={onFail}
        caption="Карта"
        overlay={null}
        overlayRef={createRef()}
        overlayTitle=""
        closeLabel=""
      />,
    );
    await waitFor(() => expect(onFail).toHaveBeenCalled());
  });
});
