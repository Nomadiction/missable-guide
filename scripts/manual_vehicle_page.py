"""Body of the vehicles page: one table with type, places, chapters, registration and edition of each vehicle.

Places come from the shown points of the vehicle layer, so a hidden point or district is never named.
"""

from __future__ import annotations

from fact_dataset import Dataset, RecordVisibility, ShownRecord
from location_reference import VEHICLE_LAYER
from manual_labels import REFERENCE_LABELS
from manual_record_parts import (
    find_shown_place_title,
    is_record_shown,
    mark_caveat,
    render_sources_line,
    render_table,
)

# Label keys of the table's columns.
COLUMN_KEYS = ("vehicle", "vehicle_type", "where", "availability", "registration", "edition")
# Joins the places of a vehicle that stands in several spots.
PLACE_SEPARATOR = ", "


def render_vehicles_body(shown: list[ShownRecord], dataset: Dataset, lang: str) -> list[str]:
    headers = [REFERENCE_LABELS[lang][key] for key in COLUMN_KEYS]
    cells = [_build_vehicle_cells(record, state, dataset, lang) for record, state in shown]
    return [*render_table(headers, cells), *render_sources_line(shown, dataset, lang)]


def _build_vehicle_cells(vehicle: dict, state: RecordVisibility, dataset: Dataset, lang: str) -> list[str]:
    labels = REFERENCE_LABELS[lang]
    edition = vehicle.get("edition")
    return [
        mark_caveat(vehicle["title"][lang], state, lang),
        labels["vehicle_types"][vehicle["type"]],
        _list_shown_places(vehicle, dataset, lang),
        _format_availability(vehicle, dataset, lang),
        _format_registration(vehicle, lang),
        labels["editions"][edition] if edition else labels["any_edition"],
    ]


def _list_shown_places(vehicle: dict, dataset: Dataset, lang: str) -> str:
    places = [
        find_shown_place_title(location, dataset, lang)
        for location in dataset.locations.values()
        if location.get(VEHICLE_LAYER) == vehicle["id"] and is_record_shown(location, dataset)
    ]
    return PLACE_SEPARATOR.join(dict.fromkeys(place for place in places if place))


def _format_availability(vehicle: dict, dataset: Dataset, lang: str) -> str:
    """Name the first and the last chapter the vehicle can be taken in, each only when the data gives it."""
    labels = REFERENCE_LABELS[lang]
    parts = []
    for field_name in ("available_from", "available_until"):
        chapter = dataset.chapters.get(vehicle.get(field_name))
        if chapter:
            parts.append(labels[field_name].format(number=chapter["number"]))
    return " ".join(parts)


def _format_registration(vehicle: dict, lang: str) -> str:
    labels = REFERENCE_LABELS[lang]
    if not vehicle["registrable"]:
        return labels["not_registrable"]
    price = vehicle.get("registration_price")
    if price is None:
        return labels["registration_price_unknown"]
    return labels["registration_free"] if price == 0 else labels["registration_price"].format(price=price)
