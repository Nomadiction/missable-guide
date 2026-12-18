"""Body of the collections page: a table of categories, then a table of sets under each category that has them.

A set whose category is hidden goes under a heading of its own, so the hidden name never shows. The points
column counts the shown points on the map of a category or set, a category counting the points of its sets too.
"""

from __future__ import annotations

from collectible_reference import CATEGORY, SET
from fact_dataset import Dataset, RecordVisibility, ShownRecord
from location_reference import COLLECTIBLE_LAYER
from manual_labels import REFERENCE_LABELS
from manual_record_parts import (
    MENU_PATH_SEPARATOR,
    is_record_shown,
    mark_caveat,
    render_sources_line,
    render_table,
)

# Label keys of the categories table's columns.
CATEGORY_COLUMN_KEYS = (
    "collection",
    "total",
    "required_for_100",
    "from_chapter",
    "missable",
    "reward",
    "progress_menu",
    "points",
)
# Label keys of a sets table's columns.
SET_COLUMN_KEYS = ("collection_set", "total", "points")


def render_collectibles_body(shown: list[ShownRecord], dataset: Dataset, lang: str) -> list[str]:
    """Return the categories table, a sets table per shown category, then the sets whose category is hidden."""
    categories = [(record, state) for record, state in shown if record["kind"] == CATEGORY]
    sets = [(record, state) for record, state in shown if record["kind"] == SET]
    lines = _render_categories_section(categories, dataset, lang) if categories else []
    return [*lines, *_render_sets_sections(categories, sets, dataset, lang)]


def _render_categories_section(rows: list[ShownRecord], dataset: Dataset, lang: str) -> list[str]:
    labels = REFERENCE_LABELS[lang]
    headers = [labels[key] for key in CATEGORY_COLUMN_KEYS]
    cells = [_build_category_cells(record, state, dataset, lang) for record, state in rows]
    return [f"## {labels['categories']}", "", *render_table(headers, cells), *render_sources_line(rows, dataset, lang)]


def _render_sets_sections(
    categories: list[ShownRecord], sets: list[ShownRecord], dataset: Dataset, lang: str
) -> list[str]:
    labels = REFERENCE_LABELS[lang]
    lines = []
    for category, _ in categories:
        category_sets = [(record, state) for record, state in sets if record["parent"] == category["id"]]
        if category_sets:
            heading = labels["sets_of"].format(category=category["title"][lang])
            lines += _render_sets_section(heading, category_sets, dataset, lang)
    shown_category_ids = {category["id"] for category, _ in categories}
    orphan_sets = [(record, state) for record, state in sets if record["parent"] not in shown_category_ids]
    if orphan_sets:
        lines += _render_sets_section(labels["sets_without_category"], orphan_sets, dataset, lang)
    return lines


def _render_sets_section(heading: str, rows: list[ShownRecord], dataset: Dataset, lang: str) -> list[str]:
    headers = [REFERENCE_LABELS[lang][key] for key in SET_COLUMN_KEYS]
    cells = [
        [mark_caveat(record["title"][lang], state, lang), str(record["total"]), _count_shown_points(record, dataset)]
        for record, state in rows
    ]
    return [f"## {heading}", "", *render_table(headers, cells), *render_sources_line(rows, dataset, lang)]


def _build_category_cells(category: dict, state: RecordVisibility, dataset: Dataset, lang: str) -> list[str]:
    return [
        mark_caveat(category["title"][lang], state, lang),
        str(category["total"]),
        _format_required_for_100(category, lang),
        _format_chapter(category.get("available_from"), dataset, lang),
        _format_missable(category, lang),
        category.get("reward", {}).get(lang, ""),
        MENU_PATH_SEPARATOR.join(category.get("progress_path", [])),
        _count_shown_points(category, dataset),
    ]


def _format_required_for_100(category: dict, lang: str) -> str:
    labels = REFERENCE_LABELS[lang]
    if "required_for_100" in category:
        return str(category["required_for_100"])
    if "required_sets" in category:
        return labels["required_sets"].format(count=category["required_sets"])
    return labels["not_in_completion"]


def _format_chapter(chapter_id: str | None, dataset: Dataset, lang: str) -> str:
    chapter = dataset.chapters.get(chapter_id)
    return REFERENCE_LABELS[lang]["chapter_number"].format(number=chapter["number"]) if chapter else ""


def _format_missable(collectible: dict, lang: str) -> str:
    labels = REFERENCE_LABELS[lang]
    if "missable" not in collectible:
        return labels["missable_unknown"]
    return labels["yes"] if collectible["missable"] else labels["no"]


def _count_shown_points(collectible: dict, dataset: Dataset) -> str:
    """Count the shown points of a collectible and, for a category, of every set inside it."""
    owner_ids = {collectible["id"]}
    if collectible["kind"] == CATEGORY:
        sets = [record for record in dataset.collectibles.values() if record.get("parent") == collectible["id"]]
        owner_ids |= {record["id"] for record in sets}
    points = [
        location
        for location in dataset.locations.values()
        if location.get(COLLECTIBLE_LAYER) in owner_ids and is_record_shown(location, dataset)
    ]
    return str(len(points))
