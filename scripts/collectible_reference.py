"""Vocabularies and field checks of the collections: categories of collectibles and the sets inside them.

A single item is never a record of its own: it exists only as a point on the map that names its category or set.
The claims, spoiler and chapter of a collectible are checked by datamodel, the same way for every kind.
"""

from __future__ import annotations

from record_fields import (
    check_bilingual_text,
    check_known_chapter,
    check_menu_path,
    check_optional_flag,
    is_positive_whole_number,
)

CATEGORY = "category"
SET = "set"
COLLECTIBLE_KINDS = (CATEGORY, SET)
# File name of the page, written next to the topic pages, so no topic may take it.
COLLECTIBLES_PAGE_NAME = "collectibles"


def check_collectible(collectible: dict, collectibles: dict[str, dict], chapters: dict[str, dict]) -> list[str]:
    """Return the problems of a category's or a set's own fields and of a set's link to its category."""
    problems = check_bilingual_text(collectible, "title")
    kind = collectible.get("kind")
    if kind not in COLLECTIBLE_KINDS:
        problems.append(f"kind must be one of {COLLECTIBLE_KINDS}")
    elif kind == SET:
        problems += _check_set_parent(collectible, collectibles)
    elif "parent" in collectible:
        problems.append("a category has no parent")
    return [
        *problems,
        *_check_counts(collectible),
        *_check_required_sets(collectible, collectibles),
        *_check_optional_fields(collectible, chapters),
    ]


def check_set_totals(collectibles: dict[str, dict]) -> list[str]:
    """Return a line per category whose sets do not add up to its total; a category without sets is not checked."""
    sums: dict[str, int] = {}
    for collectible in collectibles.values():
        if collectible.get("kind") == SET and is_positive_whole_number(collectible.get("total")):
            parent = collectible.get("parent")
            sums[parent] = sums.get(parent, 0) + collectible["total"]
    return [
        f"collectible {category_id}: sets add up to {sets_total}, total is {collectibles[category_id]['total']}"
        for category_id, sets_total in sums.items()
        if _is_category(collectibles.get(category_id)) and sets_total != collectibles[category_id].get("total")
    ]


def _check_set_parent(collectible: dict, collectibles: dict[str, dict]) -> list[str]:
    parent = collectible.get("parent")
    if parent is None:
        return ["a set needs parent"]
    if not _is_category(collectibles.get(parent)):
        return [f"parent '{parent}' is not a category"]
    return []


def _is_category(collectible: dict | None) -> bool:
    return collectible is not None and collectible.get("kind") == CATEGORY


def _check_counts(collectible: dict) -> list[str]:
    total = collectible.get("total")
    if not is_positive_whole_number(total):
        return ["total must be a positive whole number"]
    if "required_for_100" not in collectible:
        return []
    required = collectible["required_for_100"]
    if not is_positive_whole_number(required):
        return ["required_for_100 must be a positive whole number"]
    return ["required_for_100 is above total"] if required > total else []


def _check_required_sets(collectible: dict, collectibles: dict[str, dict]) -> list[str]:
    """Check the full sets 100% asks for, as the checklist counts cards and treasures instead of single items."""
    if "required_sets" not in collectible:
        return []
    if "required_for_100" in collectible:
        return ["required_for_100 and required_sets exclude each other"]
    required = collectible["required_sets"]
    if not is_positive_whole_number(required):
        return ["required_sets must be a positive whole number"]
    set_count = sum(1 for record in collectibles.values() if _is_set_of(record, collectible.get("id")))
    if set_count == 0:
        return ["required_sets needs sets"]
    return [f"required_sets is above the {set_count} sets"] if required > set_count else []


def _is_set_of(record: dict, category_id: str | None) -> bool:
    return record.get("kind") == SET and record.get("parent") == category_id


def _check_optional_fields(collectible: dict, chapters: dict[str, dict]) -> list[str]:
    problems = check_menu_path(collectible, "progress_path") if "progress_path" in collectible else []
    if "reward" in collectible:
        problems.extend(check_bilingual_text(collectible, "reward"))
    return [
        *problems,
        *check_known_chapter(collectible, "available_from", chapters),
        *check_optional_flag(collectible, "missable"),
    ]
