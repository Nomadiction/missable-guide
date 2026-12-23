"""Vocabularies and field checks of the places of the state: counties, regions and districts.

The claims, spoiler and chapter of a record are checked by datamodel, the same way for every kind.
"""

from __future__ import annotations

from record_fields import check_bilingual_text, check_known_chapter

COUNTY = "county"
REGION = "region"
DISTRICT = "district"
REGION_KINDS = (COUNTY, REGION, DISTRICT)
# Kind of the parent each kind may sit in, one level up. A county sits in nothing.
PARENT_KINDS = {REGION: COUNTY, DISTRICT: REGION}
# Kinds that must name a parent: a district always sits in a region, a region's county may be unknown to the sources.
KINDS_NEEDING_PARENT = (DISTRICT,)
# Where a place lies inside its parent, as the sources describe it in words.
DIRECTIONS = ("north", "north_east", "east", "south_east", "south", "south_west", "west", "north_west", "center")
# File name of the page, written next to the topic pages, so no topic may take it.
REGIONS_PAGE_NAME = "regions"


def check_region(region: dict, regions: dict[str, dict], chapters: dict[str, dict]) -> list[str]:
    """Return the problems of a place's own fields and of its links to its parent, neighbors and chapter."""
    problems = check_bilingual_text(region, "title")
    kind = region.get("kind")
    if kind not in REGION_KINDS:
        return [*problems, f"kind must be one of {REGION_KINDS}"]
    if "direction" in region and region["direction"] not in DIRECTIONS:
        problems.append(f"direction must be one of {DIRECTIONS}")
    problems.extend(check_known_chapter(region, "first_chapter", chapters))
    return [*problems, *_check_parent(region, regions), *_check_neighbors(region, regions)]


def has_neighbor(region: dict, other_id: str) -> bool:
    """True when the place lists the other one in its neighbors, which count only as a list."""
    neighbors = region.get("neighbors")
    return isinstance(neighbors, list) and other_id in neighbors


def _check_parent(region: dict, regions: dict[str, dict]) -> list[str]:
    kind = region["kind"]
    parent = region.get("parent")
    if kind not in PARENT_KINDS:
        return [] if parent is None else [f"a {kind} has no parent"]
    if parent is None:
        return [f"a {kind} needs parent"] if kind in KINDS_NEEDING_PARENT else []
    if regions.get(parent, {}).get("kind") != PARENT_KINDS[kind]:
        return [f"parent '{parent}' is not a {PARENT_KINDS[kind]}"]
    return []


def _check_neighbors(region: dict, regions: dict[str, dict]) -> list[str]:
    neighbors = region.get("neighbors", [])
    if not isinstance(neighbors, list):
        return ["neighbors must be a list of ids"]
    problems = []
    for neighbor_id in neighbors:
        neighbor = regions.get(neighbor_id)
        if neighbor_id == region.get("id"):
            problems.append("lists itself as a neighbor")
        elif neighbor is None:
            problems.append(f"unknown neighbor '{neighbor_id}'")
        elif neighbor.get("kind") != region["kind"]:
            problems.append(f"neighbor '{neighbor_id}' is not a {region['kind']}")
        elif not has_neighbor(neighbor, region.get("id")):
            problems.append(f"neighbor '{neighbor_id}' does not list it back")
    return problems
