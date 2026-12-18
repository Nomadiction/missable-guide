"""Vocabularies and field checks of the points on the map and of the gtadb.org landmarks they borrow coordinates from.

The claims, spoiler and chapter of a location are checked by datamodel, the same way for every kind.
"""

from __future__ import annotations

from fact_dataset import Dataset
from record_fields import check_bilingual_text, is_positive_whole_number
from region_reference import DISTRICT, REGION

# Attribution gtadb.org asks for wherever a point stands at one of its landmarks, under CC BY 4.0.
GTADB_ATTRIBUTION = "gtadb.org and all contributors, CC BY 4.0"

COLLECTIBLE_LAYER = "collectible"
VEHICLE_LAYER = "vehicle"
# Map filters of the app, one per kind of point, in the order the manual lists them.
LAYERS = ("stash", COLLECTIBLE_LAYER, VEHICLE_LAYER, "garage", "shop", "safehouse", "activity", "landmark")
# Layers whose points belong to a record of another kind; the point names it in a field called like the layer.
OWNER_LAYERS = (COLLECTIBLE_LAYER, VEHICLE_LAYER)
# Coordinates of the gtadb.org landmark the point is described next to, so they are approximate.
GTADB_ANCHOR = "gtadb-anchor"
# Coordinates read from the game screen by the owner.
OWN = "own"
# Own coordinates that match an outside map within a few metres.
CROSS_CHECKED = "cross-checked"
COORD_SOURCES = (GTADB_ANCHOR, OWN, CROSS_CHECKED)
# File name of the page, written next to the topic pages, so no topic may take it.
LOCATIONS_PAGE_NAME = "locations"


def check_location(location: dict, dataset: Dataset) -> list[str]:
    """Return the problems of a point's own fields, its place in the state, its coordinates and its owner record."""
    problems = check_bilingual_text(location, "title")
    if location.get("layer") not in LAYERS:
        problems.append(f"layer must be one of {LAYERS}")
    problems.extend(check_bilingual_text(location, "landmark_hint"))
    return [
        *problems,
        *_check_place(location, dataset.regions),
        *_check_coordinates(location, dataset.anchors),
        *_check_owner(location, dataset),
        *_check_number(location, dataset.collectibles),
    ]


def find_owner(location: dict, dataset: Dataset) -> dict | None:
    """Return the collectible or vehicle a point belongs to, None for a point of another layer."""
    layer = location.get("layer")
    if layer not in OWNER_LAYERS:
        return None
    return _list_owner_records(dataset)[layer].get(location.get(layer))


def check_anchor(anchor: dict) -> list[str]:
    """Return the problems of a gtadb.org landmark kept as a coordinate reference."""
    problems = [] if anchor.get("name") else ["missing name"]
    if not _has_numeric_coordinates(anchor):
        problems.append("x and y must be numbers")
    return problems


def _check_place(location: dict, regions: dict[str, dict]) -> list[str]:
    region_id = location.get("region")
    if regions.get(region_id, {}).get("kind") != REGION:
        return [f"region '{region_id}' is not a region"]
    district_id = location.get("district")
    if district_id is None:
        return []
    district = regions.get(district_id, {})
    if district.get("kind") != DISTRICT or district.get("parent") != region_id:
        return [f"district '{district_id}' is not a district of '{region_id}'"]
    return []


def _check_coordinates(location: dict, anchors: dict[str, dict]) -> list[str]:
    coord_source = location.get("coord_source")
    has_coordinates = "x" in location or "y" in location
    if coord_source is None:
        return ["x and y need coord_source"] if has_coordinates else []
    if coord_source not in COORD_SOURCES:
        return [f"coord_source must be one of {COORD_SOURCES}"]
    if not _has_numeric_coordinates(location):
        return ["coord_source needs numeric x and y"]
    if coord_source == GTADB_ANCHOR:
        return _check_anchor_link(location, anchors)
    return ["anchor is only for coord_source gtadb-anchor"] if "anchor" in location else []


def _check_anchor_link(location: dict, anchors: dict[str, dict]) -> list[str]:
    anchor_id = location.get("anchor")
    if anchor_id is None:
        return [f"coord_source {GTADB_ANCHOR} needs anchor"]
    anchor = anchors.get(anchor_id)
    if anchor is None:
        return [f"unknown anchor '{anchor_id}'"]
    if (location["x"], location["y"]) != (anchor.get("x"), anchor.get("y")):
        return [f"x and y differ from anchor '{anchor_id}'"]
    return []


def _check_owner(location: dict, dataset: Dataset) -> list[str]:
    owner_records = _list_owner_records(dataset)
    return [problem for layer in OWNER_LAYERS for problem in _check_owner_link(location, layer, owner_records[layer])]


def _check_owner_link(location: dict, layer: str, records: dict[str, dict]) -> list[str]:
    owner_id = location.get(layer)
    if location.get("layer") != layer:
        return [f"{layer} is only for layer {layer}"] if layer in location else []
    if owner_id is None:
        return [f"layer {layer} needs {layer}"]
    return [] if owner_id in records else [f"unknown {layer} '{owner_id}'"]


def _list_owner_records(dataset: Dataset) -> dict[str, dict[str, dict]]:
    return {COLLECTIBLE_LAYER: dataset.collectibles, VEHICLE_LAYER: dataset.vehicles}


def _check_number(location: dict, collectibles: dict[str, dict]) -> list[str]:
    """A point's number is its place in the numbering of its category or set, as the guides count it."""
    if "number" not in location:
        return []
    number = location["number"]
    if location.get("layer") != COLLECTIBLE_LAYER:
        return [f"number is only for layer {COLLECTIBLE_LAYER}"]
    if not is_positive_whole_number(number):
        return ["number must be a positive whole number"]
    owner_id = location.get(COLLECTIBLE_LAYER)
    total = collectibles.get(owner_id, {}).get("total")
    if is_positive_whole_number(total) and number > total:
        return [f"number {number} is above the total of '{owner_id}'"]
    return []


def _has_numeric_coordinates(record: dict) -> bool:
    return all(_is_number(record.get(axis)) for axis in ("x", "y"))


def _is_number(value: object) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool)
