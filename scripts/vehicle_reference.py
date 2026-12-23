"""Vocabularies and field checks of the vehicles the data knows something concrete about.

The claims, spoiler and chapter of a vehicle are checked by datamodel, the same way for every kind.
"""

from __future__ import annotations

from record_fields import (
    check_bilingual_text,
    check_known_chapter,
    check_required_flag,
    is_whole_number,
)

# Kinds of transport the game has, as the fact vehicles-types lists them.
VEHICLE_TYPES = ("car", "motorcycle", "bicycle", "boat", "jetski", "plane", "helicopter")
# Editions that bring a vehicle of their own. A vehicle without the field is in every edition.
EDITIONS = ("ultimate", "preorder", "gta_plus")
# Fields that every vehicle states as true or false.
REQUIRED_FLAGS = ("unique", "registrable")
# File name of the page, since "vehicles" is already the id of the vehicles topic.
VEHICLES_PAGE_NAME = "vehicle-list"


def check_vehicle(vehicle: dict, chapters: dict[str, dict]) -> list[str]:
    """Return the problems of a vehicle's own fields and of its links to chapters."""
    problems = check_bilingual_text(vehicle, "title")
    if not vehicle.get("model"):
        problems.append("missing model")
    if "manufacturer" in vehicle and not vehicle["manufacturer"]:
        problems.append("manufacturer must not be empty")
    if vehicle.get("type") not in VEHICLE_TYPES:
        problems.append(f"type must be one of {VEHICLE_TYPES}")
    if "edition" in vehicle and vehicle["edition"] not in EDITIONS:
        problems.append(f"edition must be one of {EDITIONS}")
    for name in REQUIRED_FLAGS:
        problems += check_required_flag(vehicle, name)
    return [*problems, *_check_registration_price(vehicle), *_check_availability(vehicle, chapters)]


def _check_registration_price(vehicle: dict) -> list[str]:
    if "registration_price" not in vehicle:
        return []
    price = vehicle["registration_price"]
    if not is_whole_number(price) or price < 0:
        return ["registration_price must be a whole number of dollars"]
    return [] if vehicle.get("registrable") is True else ["registration_price needs registrable: true"]


def _check_availability(vehicle: dict, chapters: dict[str, dict]) -> list[str]:
    problems = [
        *check_known_chapter(vehicle, "available_from", chapters),
        *check_known_chapter(vehicle, "available_until", chapters),
    ]
    if problems:
        return problems
    first = chapters.get(vehicle.get("available_from"), {}).get("number")
    last = chapters.get(vehicle.get("available_until"), {}).get("number")
    is_reversed = first is not None and last is not None and last < first
    return ["available_until comes before available_from"] if is_reversed else []
