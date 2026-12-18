"""Pieces every page built from records shares: the record with its visibility, tables, caveat marks, source lines."""

from __future__ import annotations

import datamodel
from fact_dataset import Dataset, RecordVisibility, ShownRecord
from manual_labels import LABELS, REFERENCE_LABELS
from manual_markdown import format_source_links

# Joins the menu items of a path through the game's menus in a table cell.
MENU_PATH_SEPARATOR = " > "


def classify_record_visibility(record: dict, dataset: Dataset) -> RecordVisibility:
    return datamodel.classify_visibility_by_claims(record.get("claims", []), dataset.claims)


def is_record_shown(record: dict, dataset: Dataset) -> bool:
    return classify_record_visibility(record, dataset) != RecordVisibility.HIDDEN


def collect_record_claims(records: list[dict], dataset: Dataset) -> list[dict]:
    claim_ids = dict.fromkeys(claim_id for record in records for claim_id in record["claims"])
    return [dataset.claims[claim_id] for claim_id in claim_ids]


def mark_caveat(text: str, state: RecordVisibility, lang: str) -> str:
    return f"{text} {REFERENCE_LABELS[lang]['caveat_mark']}" if state == RecordVisibility.CAVEAT else text


def render_table(headers: list[str], rows: list[list[str]]) -> list[str]:
    lines = [f"| {' | '.join(headers)} |", f"| {' | '.join(['---'] * len(headers))} |"]
    lines.extend(f"| {' | '.join(row)} |" for row in rows)
    return [*lines, ""]


def render_sources_line(rows: list[ShownRecord], dataset: Dataset, lang: str) -> list[str]:
    claims = collect_record_claims([record for record, _ in rows], dataset)
    refs = list({ref["source"]: ref for claim in claims for ref in claim["sources"]}.values())
    return [f"{LABELS[lang]['sources']}: {format_source_links(refs, dataset.sources)}.", ""]


def list_shown_mission_titles(mission_ids: list[str], dataset: Dataset, lang: str) -> list[str]:
    """Titles of the shown missions among the ids: a hidden mission's title would leak its name."""
    missions = [dataset.missions[mission_id] for mission_id in mission_ids]
    return [mission["title"][lang] for mission in missions if is_record_shown(mission, dataset)]


def find_shown_place_title(location: dict, dataset: Dataset, lang: str) -> str:
    """The district names the place when it is shown, the region otherwise, and nothing when neither is."""
    for place_id in (location.get("district"), location["region"]):
        place = dataset.regions.get(place_id)
        if place and is_record_shown(place, dataset):
            return place["title"][lang]
    return ""
