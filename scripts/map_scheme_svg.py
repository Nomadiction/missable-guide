"""SVG of the map scheme: one drawing per grid of the layout, a tile per place at its column and row.

The drawing carries no colour: tiles use currentColor and the app's CSS styles them through their classes, so one
file serves both themes. Labels are in the language of the file: the proper name stays English, and the Russian file
translates the kind of place, as the screen title does ("Округ Vice-Dale").
"""

from __future__ import annotations

from html import escape

from map_layout import COLUMN, ROW, STATE_GRID, find_grid_parent

# Id of the state's grid in file names and in the manifest, since the layout keys it by no parent.
STATE_GRID_ID = "state"
# Width of a tile in SVG user units, enough for the longest label in either language, Washington Beach.
TILE_WIDTH = 168
# Height of a tile: one line of label with room for a finger to tap it.
TILE_HEIGHT = 64
# Space between two tiles and between the tiles and the edge of the drawing.
TILE_GAP = 12
# Rounded corners of a tile, so the scheme reads as a scheme and not as a map.
TILE_CORNER_RADIUS = 8
# Label size in SVG user units, about 8 units a letter, so Washington Beach fits the tile width.
LABEL_FONT_SIZE = 14
# Baseline shift that centres a line of text vertically, about a third of the font size.
LABEL_BASELINE_SHIFT = LABEL_FONT_SIZE // 3
TILE_STEP_X = TILE_WIDTH + TILE_GAP
TILE_STEP_Y = TILE_HEIGHT + TILE_GAP


def group_cells_by_grid(cells: list[dict], regions: dict[str, dict]) -> dict[str, list[dict]]:
    """Return the cells of each grid keyed by grid id, the state's grid first, in the order of the layout file."""
    grids: dict[str, list[dict]] = {STATE_GRID_ID: []}
    for cell in cells:
        parent = find_grid_parent(cell["id"], regions)
        grids.setdefault(STATE_GRID_ID if parent is STATE_GRID else parent, []).append(cell)
    return {grid_id: grid_cells for grid_id, grid_cells in grids.items() if grid_cells}


def measure_grid(cells: list[dict]) -> tuple[int, int]:
    """Return the width and height of one grid's drawing in viewBox units, which the app draws one to a pixel."""
    width = _measure_extent(max(cell[COLUMN] for cell in cells), TILE_WIDTH)
    height = _measure_extent(max(cell[ROW] for cell in cells), TILE_HEIGHT)
    return width, height


def render_grid_svg(cells: list[dict], regions: dict[str, dict], lang: str) -> str:
    """Return the SVG text of one grid labelled in lang; cells must not be empty and each must name a place."""
    width, height = measure_grid(cells)
    tiles = [_render_tile(cell, regions[cell["id"]]["title"][lang]) for cell in cells]
    return "\n".join([
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
        f'font-size="{LABEL_FONT_SIZE}" text-anchor="middle">',
        *tiles,
        "</svg>",
        "",
    ])


def _measure_extent(last_index: int, tile_size: int) -> int:
    """Length of the drawing along one axis: the outer gap, each tile with its gap before the last, the last tile."""
    return TILE_GAP + last_index * (tile_size + TILE_GAP) + tile_size + TILE_GAP


def _render_tile(cell: dict, label: str) -> str:
    x = TILE_GAP + cell[COLUMN] * TILE_STEP_X
    y = TILE_GAP + cell[ROW] * TILE_STEP_Y
    centre_x = x + TILE_WIDTH // 2
    baseline_y = y + TILE_HEIGHT // 2 + LABEL_BASELINE_SHIFT
    return (
        f'<g class="place" data-place="{escape(cell["id"])}">'
        f'<rect x="{x}" y="{y}" width="{TILE_WIDTH}" height="{TILE_HEIGHT}" rx="{TILE_CORNER_RADIUS}" '
        f'fill="none" stroke="currentColor"/>'
        f'<text x="{centre_x}" y="{baseline_y}" fill="currentColor">{escape(label)}</text>'
        "</g>"
    )
