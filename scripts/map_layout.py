"""Layout of the map scheme: the cell each place tile takes in the grid of its parent.

A parent's grid holds its child places, and places without a parent share the grid of the state. The cells are
drawn by hand, and these checks keep them faithful to the places' neighbors and directions.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable, Iterator
from itertools import combinations
from typing import NamedTuple

from record_fields import MAX_OPEN_SPOILER, is_whole_number
from region_reference import has_neighbor

# Parent key of the state's grid, where counties and places without a parent sit.
STATE_GRID = None
# Index of the first column and the first row of a grid.
FIRST_CELL_INDEX = 0
# Largest step along a column or a row between two cells that touch, at a side or a corner.
TOUCHING_STEP = 1
# The scheme is one for every player and names every place, so it holds only levels shown in every mode.
MAX_SCHEME_SPOILER = MAX_OPEN_SPOILER
COLUMN = "col"
ROW = "row"


class Position(NamedTuple):
    col: int
    row: int


# Child positions of each parent, keyed by place id in the order of the layout file.
Grids = dict[str | None, dict[str, Position]]


def _read_column(position: Position) -> int:
    return position.col


def _read_row(position: Position) -> int:
    return position.row


def _is_in_first_half(index: int, first_index: int, last_index: int) -> bool:
    """True for an index no further from the first one than from the last, the middle included."""
    return 2 * index <= first_index + last_index


def _is_in_second_half(index: int, first_index: int, last_index: int) -> bool:
    """True for an index no further from the last one than from the first, the middle included."""
    return 2 * index >= first_index + last_index


class Half(NamedTuple):
    read_index: Callable[[Position], int]
    contains: Callable[[int, int, int], bool]
    name: str


NORTH = Half(_read_row, _is_in_first_half, "northern half")
SOUTH = Half(_read_row, _is_in_second_half, "southern half")
WEST = Half(_read_column, _is_in_first_half, "western half")
EAST = Half(_read_column, _is_in_second_half, "eastern half")
# Halves of its parent's grid a place must stand in, by the direction the sources give for it, and none for center.
DIRECTION_HALVES = {
    "north": (NORTH,),
    "north_east": (NORTH, EAST),
    "east": (EAST,),
    "south_east": (SOUTH, EAST),
    "south": (SOUTH,),
    "south_west": (SOUTH, WEST),
    "west": (WEST,),
    "north_west": (NORTH, WEST),
    "center": (),
}


def check_map_cell(cell: dict, regions: dict[str, dict]) -> list[str]:
    """Return the problems of one cell: it names a place, and its column and row are indexes of a grid."""
    problems = [] if cell["id"] in regions else ["no place with this id"]
    for axis in (COLUMN, ROW):
        if not _is_grid_index(cell.get(axis)):
            problems.append(f"{axis} must be a whole number from {FIRST_CELL_INDEX}")
    return problems


def check_map_layout(cells: dict[str, dict], regions: dict[str, dict]) -> list[str]:
    """Return a line per place without a cell or with a spoiling name, per shared cell, per pair of neighbors apart,
    per place off its half.

    Cells that name no place or hold no valid position are left to check_map_cell and skipped here.
    """
    grids = _group_positions_by_grid(cells, regions)
    return [
        *_find_places_without_cell(cells, regions),
        *_find_spoiling_places(regions),
        *_find_shared_cells(grids),
        *_find_neighbors_apart(grids, regions),
        *_find_places_off_their_half(grids, regions),
    ]


def _is_grid_index(value: object) -> bool:
    return is_whole_number(value) and value >= FIRST_CELL_INDEX


def _has_grid_position(cell: dict) -> bool:
    return _is_grid_index(cell.get(COLUMN)) and _is_grid_index(cell.get(ROW))


def find_grid_parent(place_id: str, regions: dict[str, dict]) -> str | None:
    """Return the id of the place whose grid holds this place, or STATE_GRID for a place with no parent."""
    return regions[place_id].get("parent", STATE_GRID)


def _group_positions_by_grid(cells: dict[str, dict], regions: dict[str, dict]) -> Grids:
    grids: Grids = {}
    for place_id, cell in cells.items():
        if place_id in regions and _has_grid_position(cell):
            grids.setdefault(find_grid_parent(place_id, regions), {})[place_id] = Position(cell[COLUMN], cell[ROW])
    return grids


def _find_places_without_cell(cells: dict[str, dict], regions: dict[str, dict]) -> list[str]:
    return [f"region {place_id}: no cell on the map layout" for place_id in regions if place_id not in cells]


# The list on the screen hides a spoiling place, but the one picture for every player would still show its name.
def _find_spoiling_places(regions: dict[str, dict]) -> list[str]:
    return [
        f"region {place_id}: the scheme names every place, so spoiler must be at most {MAX_SCHEME_SPOILER}"
        for place_id, place in regions.items()
        if not _is_safe_on_scheme(place)
    ]


def _is_safe_on_scheme(place: dict) -> bool:
    return is_whole_number(place.get("spoiler")) and place["spoiler"] <= MAX_SCHEME_SPOILER


def _find_shared_cells(grids: Grids) -> list[str]:
    return [
        f"map cells {first} and {second} share col {first_position.col}, row {first_position.row}"
        for (first, first_position), (second, second_position) in _pair_siblings(grids)
        if first_position == second_position
    ]


def _find_neighbors_apart(grids: Grids, regions: dict[str, dict]) -> list[str]:
    """Neighbors under different parents sit in different grids, so only neighbors in one grid are compared."""
    return [
        f"map cells {first} and {second}: neighbors that do not touch"
        for (first, first_position), (second, second_position) in _pair_siblings(grids)
        if has_neighbor(regions[first], second) and not _are_touching(first_position, second_position)
    ]


def _pair_siblings(grids: Grids) -> Iterator[tuple[tuple[str, Position], tuple[str, Position]]]:
    """Yield every pair of places that share a grid, each pair once, in the order of the layout file."""
    for grid in grids.values():
        yield from combinations(grid.items(), 2)


def _are_touching(first: Position, second: Position) -> bool:
    return max(abs(first.col - second.col), abs(first.row - second.row)) <= TOUCHING_STEP


def _find_places_off_their_half(grids: Grids, regions: dict[str, dict]) -> list[str]:
    problems = []
    for grid in grids.values():
        for place_id, position in grid.items():
            direction = regions[place_id].get("direction")
            for half in _find_halves(direction):
                if not _is_in_half(position, grid.values(), half):
                    problems.append(f"map cell {place_id}: direction {direction} needs the {half.name} of its parent")
    return problems


def _find_halves(direction: object) -> tuple[Half, ...]:
    """Return no halves for a direction region_reference already rejects, a list or an unknown word among them."""
    return DIRECTION_HALVES.get(direction, ()) if isinstance(direction, str) else ()


def _is_in_half(position: Position, grid_positions: Iterable[Position], half: Half) -> bool:
    indexes = [half.read_index(other) for other in grid_positions]
    return half.contains(half.read_index(position), min(indexes), max(indexes))
