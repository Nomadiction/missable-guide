"""Body of the points-on-the-map page: one table per layer with the district, the verbal landmark and the coordinates.

The header, the patch line and the caveat note around the body come from manual_reference_pages,
the same as for every other reference page. Only shown places and owners are named, so a hidden district
or collection never leaks through a point's row, and coordinates borrowed from gtadb.org end the page
with their attribution. Points of a collection or a vehicle get one more column that names it.
"""

from __future__ import annotations

from fact_dataset import Dataset, RecordVisibility, ShownRecord
from location_reference import GTADB_ANCHOR, LAYERS, OWNER_LAYERS, find_owner
from manual_labels import REFERENCE_LABELS
from manual_record_parts import (
    find_shown_place_title,
    is_record_shown,
    mark_caveat,
    render_sources_line,
    render_table,
)

# Label keys of a layer table's columns.
COLUMN_KEYS = ("place", "district", "landmark", "coordinates")
# The same for a layer whose points belong to a collection or a vehicle, which the extra column names.
OWNER_COLUMN_KEYS = ("place", "district", "owner", "landmark", "coordinates")


def render_locations_body(shown: list[ShownRecord], dataset: Dataset, lang: str) -> list[str]:
    """Return a section per layer that has shown points, in the order of LAYERS, then the gtadb attribution if due."""
    lines = []
    for layer in LAYERS:
        rows = [(record, state) for record, state in shown if record["layer"] == layer]
        if rows:
            lines += _render_layer_section(layer, rows, dataset, lang)
    return [*lines, *_render_gtadb_attribution(shown, lang)]


def _render_layer_section(layer: str, rows: list[ShownRecord], dataset: Dataset, lang: str) -> list[str]:
    labels = REFERENCE_LABELS[lang]
    headers = [labels[key] for key in (OWNER_COLUMN_KEYS if layer in OWNER_LAYERS else COLUMN_KEYS)]
    cells = [_build_location_cells(record, state, dataset, lang) for record, state in rows]
    return [f"## {labels['layers'][layer]}", "", *render_table(headers, cells), *render_sources_line(rows, dataset, lang)]


def _build_location_cells(location: dict, state: RecordVisibility, dataset: Dataset, lang: str) -> list[str]:
    owner_cells = [_find_shown_owner_title(location, dataset, lang)] if location["layer"] in OWNER_LAYERS else []
    return [
        mark_caveat(location["title"][lang], state, lang),
        find_shown_place_title(location, dataset, lang),
        *owner_cells,
        location["landmark_hint"][lang],
        _format_coordinates(location, lang),
    ]


def _find_shown_owner_title(location: dict, dataset: Dataset, lang: str) -> str:
    owner = find_owner(location, dataset)
    return owner["title"][lang] if owner and is_record_shown(owner, dataset) else ""


def _format_coordinates(location: dict, lang: str) -> str:
    if "coord_source" not in location:
        return ""
    is_approximate = location["coord_source"] == GTADB_ANCHOR
    template = REFERENCE_LABELS[lang]["coordinates_approximate" if is_approximate else "coordinates_exact"]
    return template.format(x=round(location["x"]), y=round(location["y"]))


def _render_gtadb_attribution(shown: list[ShownRecord], lang: str) -> list[str]:
    if all(record.get("coord_source") != GTADB_ANCHOR for record, _ in shown):
        return []
    return [REFERENCE_LABELS[lang]["gtadb_attribution"], ""]
