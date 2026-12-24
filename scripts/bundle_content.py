"""Content of the app bundle, built from a validated dataset: a main file per language and one sources file.

What reaches the bundle follows the manual's rules, so the app and the manual never disagree: verified and disputed
claims with every variant, and tips, guides and records whose claims are all publishable, flagged when one is disputed.
"""

from __future__ import annotations

import card_badges
import datamodel
import fact_chapters
import guide_reference
import hidden_trophies
import place_guides
import source_checks
from fact_dataset import Dataset, RecordVisibility, ShownRecord, TopicGroup
from map_layout import COLUMN, ROW
from record_fields import (
    LANGUAGES,
    find_latest_patch,
    has_both_languages,
    read_fact_chapter,
    read_patch_name,
    read_tip_spoiler,
)

# Key a record's claim ids move to in the bundle, the name the app's screens use.
FACTS_KEY = "facts"
# Key that holds the text when a bilingual field carries other keys, such as an ending requirement's claim.
TEXT_KEY = "text"
# Flag of a fact whose text names a trophy the game hides until it is earned.
NAMES_HIDDEN_TROPHY_KEY = "names_hidden_trophy"
# Fields of a source the app shows in the "Where from" block of a card.
SOURCE_FIELDS = ("id", "name", "url", "tier")
# Fields for the project's own bookkeeping, which never reach players whatever record carries them.
SERVICE_FIELDS = frozenset({"owner_hypothesis", "recheck_after_patch", fact_chapters.COMMON_TITLE_FLAG})


def build_main_file(dataset: Dataset, lang: str) -> dict:
    """Return the main file of one language from a dataset that passed datamodel.validate_dataset."""
    claims = _select_publishable_claims(dataset)
    records = _select_shown_records(dataset)
    trophy_names = hidden_trophies.HiddenTrophyNames(dataset)
    badges = _collect_badges(dataset, claims, records)
    guides = _select_shown_guides(dataset)
    record_lists = _build_record_lists(records, lang)
    return {
        "lang": lang,
        "groups": [group.value for group in TopicGroup],
        "patches": _select_checked_patches(dataset, claims),
        "topics": [_build_topic(topic, claims, lang) for topic in dataset.topics.values()],
        "facts": _build_facts(claims, dataset, badges, trophy_names, lang),
        "tips": [_build_tip(tip, visibility, dataset, lang) for tip, visibility in _select_shown_tips(dataset)],
        "guides": [_build_guide(guide, visibility, lang) for guide, visibility in guides],
        **record_lists,
        "regions": _add_place_guides(record_lists["regions"], [guide for guide, _ in guides], dataset),
        "map_layout": _select_shown_cells(dataset.map_cells, records["regions"]),
    }


def select_shown_map_cells(dataset: Dataset) -> list[dict]:
    """Cells of the map scheme whose place is shown, the cells of map_layout and of the drawn grids alike."""
    return _select_shown_cells(dataset.map_cells, _select_shown_records(dataset)["regions"])


def build_sources_file(dataset: Dataset) -> dict:
    """Return the sources cited by a publishable claim or one of its variants, in the order of data/sources/.

    Source names and links are the same in every language, so one file serves both.
    """
    cited = {
        ref["source"]
        for claim in _select_publishable_claims(dataset).values()
        for ref in source_checks.list_claim_source_refs(claim)
    }
    cited_sources = [source for source_id, source in dataset.sources.items() if source_id in cited]
    return {"sources": [{field: source[field] for field in SOURCE_FIELDS} for source in cited_sources]}


def list_reference_kinds(dataset: Dataset) -> dict[str, dict[str, dict]]:
    """Records of the reference, story and map screens and trophies, keyed by the name of their list in the bundle."""
    return {
        "controls": dataset.controls,
        "settings": dataset.settings,
        "cheats": dataset.cheats,
        "chapters": dataset.chapters,
        "missions": dataset.missions,
        "endings": dataset.endings,
        "regions": dataset.regions,
        "locations": dataset.locations,
        "collectibles": dataset.collectibles,
        "vehicles": dataset.vehicles,
        "trophies": dataset.trophies,
    }


def find_latest_checked_patch(dataset: Dataset) -> dict | None:
    """The newest patch a publishable claim was checked against, or None while no claim is publishable."""
    checked = _select_checked_patches(dataset, _select_publishable_claims(dataset))
    if not checked:
        return None
    return find_latest_patch(checked)


def _select_publishable_claims(dataset: Dataset) -> dict[str, dict]:
    return {claim_id: claim for claim_id, claim in dataset.claims.items() if claim["status"] in datamodel.PUBLISHABLE}


def _select_checked_patches(dataset: Dataset, claims: dict[str, dict]) -> list[dict]:
    checked_ids = {claim["patch_checked"] for claim in claims.values()}
    checked = [patch for patch_id, patch in dataset.patches.items() if patch_id in checked_ids]
    return [_build_patch(patch) for patch in checked]


def _build_patch(patch: dict) -> dict:
    """The name a card shows for the patch, its date and Rockstar's notes, null when the notes have no page."""
    return {
        "id": patch["id"],
        "name": read_patch_name(patch),
        "released_at": patch["released_at"],
        "notes_url": patch.get("notes_url"),
    }


def _select_shown_records(dataset: Dataset) -> dict[str, list[ShownRecord]]:
    kinds = list_reference_kinds(dataset)
    return {
        kind: datamodel.select_shown_reference_records(records.values(), dataset.claims)
        for kind, records in kinds.items()
    }


def _select_shown_tips(dataset: Dataset) -> list[ShownRecord]:
    return datamodel.select_shown_tips(dataset.tips.values(), dataset.claims)


def _select_shown_guides(dataset: Dataset) -> list[ShownRecord]:
    guides = guide_reference.collect_guides_with_claims(dataset.guides)
    return datamodel.select_shown_reference_records(guides.values(), dataset.claims)


def _collect_badges(
    dataset: Dataset, claims: dict[str, dict], records: dict[str, list[ShownRecord]]
) -> dict[str, card_badges.CardBadges]:
    """Only shown records count, chapters included, so a badge never points at something the app does not show."""
    shown_chapters = {chapter["id"]: chapter for chapter, _ in records["chapters"]}
    missions = [mission for mission, _ in records["missions"]]
    collectibles = [collectible for collectible, _ in records["collectibles"]]
    linked = card_badges.link_records_to_claims(missions, collectibles, shown_chapters)
    return card_badges.collect_card_badges(claims, dataset.topics, linked)


def _build_topic(topic: dict, claims: dict[str, dict], lang: str) -> dict:
    return {
        "id": topic["id"],
        "title": topic["title"][lang],
        "group": topic["group"],
        "spoiler": topic["spoiler"],
        "chapter_min": topic["chapter_min"],
        FACTS_KEY: [claim_id for claim_id, claim in claims.items() if claim["topic"] == topic["id"]],
        **({"chapter": topic["chapter"]} if "chapter" in topic else {}),
        **({"sections": _build_sections(topic["sections"], claims, lang)} if "sections" in topic else {}),
    }


def _build_sections(sections: list[dict], claims: dict[str, dict], lang: str) -> list[dict]:
    """Sections with their shown claims; one whose every claim is still unverified would be an empty heading."""
    built = [
        {
            "id": section["id"],
            "title": section["title"][lang],
            FACTS_KEY: [claim_id for claim_id in section["claims"] if claim_id in claims],
        }
        for section in sections
    ]
    return [section for section in built if section[FACTS_KEY]]


def _build_facts(
    claims: dict[str, dict],
    dataset: Dataset,
    badges: dict[str, card_badges.CardBadges],
    trophy_names: hidden_trophies.HiddenTrophyNames,
    lang: str,
) -> list[dict]:
    return [
        {
            **_build_fact(claim, dataset.topics[claim["topic"]], badges[claim_id], lang),
            # Only on the few facts it is true for, since every fact carries the rest.
            **({NAMES_HIDDEN_TROPHY_KEY: True} if trophy_names.find_in_claim(claim) else {}),
        }
        for claim_id, claim in claims.items()
    ]


def _build_fact(claim: dict, topic: dict, badges: card_badges.CardBadges, lang: str) -> dict:
    """The spoiler filter reads the fact's chapter_min (its topic's unless it has its own), the card shows from_chapter
    as a hint, so it may be lower."""
    return {
        "id": claim["id"],
        "topic": claim["topic"],
        "text": claim["statement"][lang],
        "status": claim["status"],
        "confidence": claim["confidence"],
        "spoiler": claim["spoiler"],
        "chapter_min": read_fact_chapter(claim, topic),
        "from_chapter": badges.from_chapter,
        "missable": badges.missable,
        "checked_at": claim["checked_at"],
        "patch": claim["patch_checked"],
        "sources": _list_source_ids(claim["sources"]),
        "variants": [_build_variant(variant, lang) for variant in claim.get("variants", [])],
    }


def _build_variant(variant: dict, lang: str) -> dict:
    return {"text": variant["statement"][lang], "sources": _list_source_ids(variant["sources"])}


def _list_source_ids(refs: list[dict]) -> list[str]:
    return [ref["source"] for ref in refs]


def _build_tip(tip: dict, visibility: RecordVisibility, dataset: Dataset, lang: str) -> dict:
    """A tip carries its own spoiler level and chapter, its topic's for whichever it has none of."""
    topic = dataset.topics[tip["topic"]]
    return {
        "id": tip["id"],
        "topic": tip["topic"],
        "text": tip["advice"][lang],
        "priority": tip["priority"],
        "spoiler": read_tip_spoiler(tip, topic),
        "chapter_min": read_fact_chapter(tip, topic),
        FACTS_KEY: tip["based_on"],
        "disputed": visibility == RecordVisibility.CAVEAT,
    }


def _build_guide(guide: dict, visibility: RecordVisibility, lang: str) -> dict:
    """A guide from collect_guides_with_claims. Steps keep the order of data/, and a line it lacks has no key at all."""
    mark = guide_reference.read_mark(guide)
    return {
        "id": guide["id"],
        "topic": guide["topic"],
        "title": guide["title"][lang],
        "spoiler": guide["spoiler"],
        "chapter_min": guide["chapter_min"],
        "steps": [{"n": step["n"], **_build_guide_line(step, lang)} for step in guide["steps"]],
        **{
            name: {**_build_guide_line(guide[name], lang), **_pick_line_link(guide[name], name)}
            for name in guide_reference.OPTIONAL_LINES
            if name in guide
        },
        "mark": {"kind": mark.kind, "id": mark.record_id},
        "covers": guide_reference.collect_covered_ids(guide),
        FACTS_KEY: guide["claims"],
        "disputed": visibility == RecordVisibility.CAVEAT,
    }


def _build_guide_line(line: dict, lang: str) -> dict:
    return {TEXT_KEY: line[lang], FACTS_KEY: line["claims"]}


def _pick_line_link(line: dict, name: str) -> dict:
    link = guide_reference.LINE_LINKS.get(name)
    return {link.key: line[link.key]} if link and link.key in line else {}


def _build_record_lists(records: dict[str, list[ShownRecord]], lang: str) -> dict[str, list[dict]]:
    return {
        kind: [_build_record(record, visibility, lang) for record, visibility in shown]
        for kind, shown in records.items()
    }


def _add_place_guides(places: list[dict], guides: list[dict], dataset: Dataset) -> list[dict]:
    """The places of the map, each with the ids of the shown guides that name it."""
    shown_places = [dataset.regions[place["id"]] for place in places]
    guide_ids = place_guides.map_guides_to_places(guides, shown_places)
    return [{**place, "guides": guide_ids[place["id"]]} for place in places]


def _build_record(record: dict, visibility: RecordVisibility, lang: str) -> dict:
    """Every field as in data/ but the service ones, texts in one language, claims under facts, a disputed flag."""
    fields = {
        FACTS_KEY if key == "claims" else key: _pick_language(value, lang)
        for key, value in record.items()
        if key not in SERVICE_FIELDS
    }
    return {**fields, "disputed": visibility == RecordVisibility.CAVEAT}


def _pick_language(value: object, lang: str) -> object:
    """Replace every bilingual text inside the value with its text in one language, keeping the value's other keys."""
    if isinstance(value, list):
        return [_pick_language(item, lang) for item in value]
    if not isinstance(value, dict):
        return value
    other_fields = {key: _pick_language(item, lang) for key, item in value.items() if key not in LANGUAGES}
    if not any(key in value for key in LANGUAGES):
        return other_fields
    if not has_both_languages(value):
        raise ValueError(f"bilingual text without every language would vanish from a bundle file: {value!r}")
    return {TEXT_KEY: value[lang], **other_fields} if other_fields else value[lang]


def _select_shown_cells(cells: dict[str, dict], shown_regions: list[ShownRecord]) -> list[dict]:
    shown_ids = {region["id"] for region, _ in shown_regions}
    shown_cells = [(place_id, cell) for place_id, cell in cells.items() if place_id in shown_ids]
    return [{"id": place_id, COLUMN: cell[COLUMN], ROW: cell[ROW]} for place_id, cell in shown_cells]
