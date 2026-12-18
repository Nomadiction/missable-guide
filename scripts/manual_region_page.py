"""Body of the counties and districts page: the counties, their regions, then the districts of each region.

The header, the patch line and the caveat note around the body come from manual_reference_pages,
the same as for every other reference page. Only shown places are named, neighbors included, so a
hidden place never leaks through another place's row.
"""

from __future__ import annotations

from fact_dataset import Dataset, RecordVisibility, ShownRecord
from manual_labels import REFERENCE_LABELS
from manual_record_parts import mark_caveat, render_sources_line, render_table
from region_reference import COUNTY, DISTRICT, PARENT_KINDS, REGION

# Joins the titles of a place's neighbors in its table cell.
NEIGHBOR_SEPARATOR = ", "


def render_regions_body(shown: list[ShownRecord], dataset: Dataset, lang: str) -> list[str]:
    """Return a table of the counties, a section per county with its regions, then one per region with its districts."""
    by_id = {record["id"]: (record, state) for record, state in shown}
    counties = [(record, state) for record, state in shown if record["kind"] == COUNTY]
    counties_heading = REFERENCE_LABELS[lang]["counties"]
    county_lines = _render_section(counties_heading, counties, counties, by_id, dataset, lang) if counties else []
    return [
        *county_lines,
        *_render_level(shown, by_id, REGION, "regions_without_county", dataset, lang),
        *_render_level(shown, by_id, DISTRICT, "districts_without_region", dataset, lang),
    ]


def _render_level(
    shown: list[ShownRecord],
    by_id: dict[str, ShownRecord],
    child_kind: str,
    orphan_key: str,
    dataset: Dataset,
    lang: str,
) -> list[str]:
    """Return a section per shown parent of child_kind places, and one more for places whose parent is not shown."""
    children = [(record, state) for record, state in shown if record["kind"] == child_kind]
    parents = [(record, state) for record, state in shown if record["kind"] == PARENT_KINDS[child_kind]]
    lines = []
    for parent, parent_state in parents:
        rows = [row for row in children if row[0].get("parent") == parent["id"]]
        if rows:
            heading = _format_parent_heading(mark_caveat(parent["title"][lang], parent_state, lang), child_kind, lang)
            lines += _render_section(heading, [(parent, parent_state), *rows], rows, by_id, dataset, lang)
    orphans = [row for row in children if row[0].get("parent") not in by_id]
    if orphans:
        lines += _render_section(REFERENCE_LABELS[lang][orphan_key], orphans, orphans, by_id, dataset, lang)
    return lines


def _format_parent_heading(parent_title: str, child_kind: str, lang: str) -> str:
    """A county heading is its own name; a region heading says the rows below are its districts."""
    if child_kind == DISTRICT:
        return REFERENCE_LABELS[lang]["districts_of"].format(region=parent_title)
    return parent_title


def _render_section(
    heading: str,
    source_rows: list[ShownRecord],
    rows: list[ShownRecord],
    by_id: dict[str, ShownRecord],
    dataset: Dataset,
    lang: str,
) -> list[str]:
    labels = REFERENCE_LABELS[lang]
    headers = [labels[key] for key in ("place", "side", "neighbors", "first_visit")]
    cells = [_build_place_cells(record, state, by_id, dataset, lang) for record, state in rows]
    return [f"## {heading}", "", *render_table(headers, cells), *render_sources_line(source_rows, dataset, lang)]


def _build_place_cells(
    place: dict, state: RecordVisibility, by_id: dict[str, ShownRecord], dataset: Dataset, lang: str
) -> list[str]:
    labels = REFERENCE_LABELS[lang]
    side = labels["directions"][place["direction"]] if "direction" in place else ""
    shown_neighbors = [neighbor_id for neighbor_id in place.get("neighbors", []) if neighbor_id in by_id]
    neighbors = [by_id[neighbor_id][0]["title"][lang] for neighbor_id in shown_neighbors]
    chapter = dataset.chapters.get(place.get("first_chapter"))
    first_visit = labels["chapter_number"].format(number=chapter["number"]) if chapter else ""
    return [mark_caveat(place["title"][lang], state, lang), side, NEIGHBOR_SEPARATOR.join(neighbors), first_visit]
