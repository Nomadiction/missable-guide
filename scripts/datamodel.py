"""Loading and validation of the fact data in data/.

The rules implemented here are the ones written down in
docs/research/04-data-model.md and docs/decisions/. If a rule changes there,
it changes here.
"""

from __future__ import annotations

import datetime as dt
import re
from collections.abc import Callable, Iterable
from pathlib import Path
from typing import NamedTuple
from urllib.parse import urlsplit

import yaml

import collectible_reference
import fact_chapters
import game_reference
import guide_reference
import hidden_trophies
import location_reference
import map_layout
import region_reference
import russian_text
import source_checks
import story_reference
import topic_sections
import trophy_reference
import vehicle_reference
from fact_dataset import (
    INDEX_PAGE_NAME,
    PUBLISHABLE,
    ClaimStatus,
    Confidence,
    Dataset,
    RecordVisibility,
    ShownRecord,
    TopicGroup,
)
from record_fields import (
    LANGUAGES,
    check_bilingual_text,
    check_optional_flag,
    check_spoiler_covers_claims,
    check_spoiler_level,
    has_both_languages,
    is_whole_number,
    read_tip_spoiler,
)

TIERS = ("A", "B", "C", "D", "E")
SOURCE_KINDS = ("official", "patch_notes", "statement", "ingame", "editorial", "fan_db", "guide", "video", "forum")
STATUSES = tuple(status.value for status in ClaimStatus)
CONFIDENCES = tuple(confidence.value for confidence in Confidence)
TOPIC_GROUPS = tuple(group.value for group in TopicGroup)
PLATFORMS = ("ps5", "xsx")

# Tier of Rockstar's own pages and the game screen, the only one that allows confidence high.
OFFICIAL_TIER = "A"
# Strong tiers, Rockstar and editorial outlets: one such source among two independent ones verifies a claim.
STRONG_TIERS = (OFFICIAL_TIER, "B")
# Source kinds that show the game screen and carry a verified claim like a strong tier does.
STRONG_KINDS = ("video", "ingame")
# Kind of Rockstar's notes to a title update. One such page carries a claim, as the only record of what changed.
PATCH_NOTES_KIND = "patch_notes"
# Kind of Rockstar's own words on record (an interview, a letter to the press, the credits), which have one origin.
STATEMENT_KIND = "statement"
# Name a claim resting on Rockstar's words alone carries in both languages, so the reader knows whose word it is.
STATEMENT_SPEAKER = "Rockstar"
# Tier of fan databases with a track record, the weakest one that can carry a verified claim.
FAN_DB_TIER = "C"
# Independent origins a verified claim needs when one of its sources is strong.
MIN_ORIGINS_WITH_STRONG_SOURCE = 2
# Independent origins a verified claim needs when none of its sources is strong.
MIN_ORIGINS_WITHOUT_STRONG_SOURCE = 3
# Independent fan database origins a verified claim needs when none of its sources is strong.
MIN_FAN_DB_ORIGINS = 2
# The one confidence a verified claim may have when none of its sources is strong.
CONFIDENCE_WITHOUT_STRONG_SOURCE = Confidence.LOW
# Host prefix that leads to the same site with or without it, so www.site.com and site.com are one site.
WWW_PREFIX = "www."
# Every source and patch link is a public web page read over a secure connection.
HTTPS_PREFIX = "https://"
# A data date as the app reads it: four digits of year, two of month, two of day.
ISO_DAY_PATTERN = re.compile(r"\d{4}-\d{2}-\d{2}")
# PyYAML counts lines and columns of an error from zero, an editor from one.
MARK_TO_EDITOR_OFFSET = 1
# Page names written next to the topic pages, so no topic id may take one of them.
RESERVED_PAGE_NAMES = (
    INDEX_PAGE_NAME,
    *game_reference.REFERENCE_PAGE_NAMES,
    *story_reference.STORY_PAGE_NAMES,
    region_reference.REGIONS_PAGE_NAME,
    location_reference.LOCATIONS_PAGE_NAME,
    collectible_reference.COLLECTIBLES_PAGE_NAME,
    vehicle_reference.VEHICLES_PAGE_NAME,
    trophy_reference.TROPHIES_PAGE_NAME,
    guide_reference.GUIDES_PAGE_NAME,
)


class RecordFolder(NamedTuple):
    """A Dataset field of records, the data/ folder it is read from and the singular a load error names it by."""

    field_name: str
    folder: str
    kind: str


RECORD_FOLDERS = (
    RecordFolder("sources", "sources", "source"),
    RecordFolder("patches", "patches", "patch"),
    RecordFolder("topics", "claims", "topic"),
    RecordFolder("tips", "tips", "tip"),
    RecordFolder("controls", "controls", "control"),
    RecordFolder("settings", "settings", "setting"),
    RecordFolder("cheats", "cheats", "cheat"),
    RecordFolder("chapters", "chapters", "chapter"),
    RecordFolder("missions", "missions", "mission"),
    RecordFolder("endings", "endings", "ending"),
    RecordFolder("regions", "regions", "region"),
    RecordFolder("anchors", "anchors", "anchor"),
    RecordFolder("locations", "locations", "location"),
    RecordFolder("collectibles", "collectibles", "collectible"),
    RecordFolder("vehicles", "vehicles", "vehicle"),
    RecordFolder("trophies", "trophies", "trophy"),
    RecordFolder("guides", "guides", "guide"),
    RecordFolder("map_cells", "map_layout", "map cell"),
)


def load_dataset(data_dir: Path) -> Dataset:
    """Read every data folder. Problems of reading and indexing are kept in errors, for validate_dataset to report."""
    records: dict[str, dict[str, dict]] = {}
    errors: list[str] = []
    for field_name, folder, kind in RECORD_FOLDERS:
        records[field_name], folder_errors = _load_records(data_dir, folder, kind)
        errors.extend(folder_errors)
    records["topics"] = _order_topics(records["topics"])
    claims, claim_errors = _collect_claims(records["topics"])
    return Dataset(**records, claims=claims, errors=[*errors, *claim_errors])


def _load_records(data_dir: Path, folder: str, kind: str) -> tuple[dict[str, dict], list[str]]:
    """Read and index every record of one data folder, with the problems of both steps."""
    records, read_errors = _read_records(data_dir / folder)
    indexed, index_errors = _index_records_by_id(records, kind)
    return indexed, [*read_errors, *index_errors]


def _read_records(directory: Path) -> tuple[list[tuple[Path, dict]], list[str]]:
    """Return every record under a directory and a line per unreadable file; a file holds one record or a list."""
    records: list[tuple[Path, dict]] = []
    errors: list[str] = []
    if not directory.is_dir():
        return records, errors
    for path in sorted(directory.glob("*.yaml")):
        try:
            loaded = yaml.safe_load(path.read_text(encoding="utf-8"))
        except (yaml.YAMLError, UnicodeDecodeError) as error:
            errors.append(describe_read_error(path, error))
            continue
        if loaded is None:
            continue
        items = loaded if isinstance(loaded, list) else [loaded]
        records.extend((path, item) for item in items)
    return records, errors


def describe_read_error(path: Path, error: Exception) -> str:
    """One report line for a file YAML cannot read, with the line and column the editor shows."""
    mark = getattr(error, "problem_mark", None)
    place = ""
    if mark:
        place = f" at line {mark.line + MARK_TO_EDITOR_OFFSET}, column {mark.column + MARK_TO_EDITOR_OFFSET}"
    problem = getattr(error, "problem", None) or str(error)
    return f"{path.name}: cannot read YAML{place}: {problem}"


def _index_records_by_id(records: list[tuple[Path, dict]], kind: str) -> tuple[dict[str, dict], list[str]]:
    indexed: dict[str, dict] = {}
    errors: list[str] = []
    for path, record in records:
        if not isinstance(record, dict) or not record.get("id"):
            errors.append(f"{path.name}: {kind} without id")
            continue
        if record["id"] in indexed:
            errors.append(f"{path.name}: duplicate {kind} id '{record['id']}'")
            continue
        indexed[record["id"]] = record
    return indexed, errors


def _order_topics(topics: dict[str, dict]) -> dict[str, dict]:
    """The manual and the bundle list topics as the owner ordered them, and a topic without an order goes last."""

    def read_sort_key(topic: dict) -> tuple[bool, int, str]:
        order = topic.get("order")
        return (not is_whole_number(order), order if is_whole_number(order) else 0, str(topic["id"]))

    return {topic["id"]: topic for topic in sorted(topics.values(), key=read_sort_key)}


def _collect_claims(topics: dict[str, dict]) -> tuple[dict[str, dict], list[str]]:
    """Index every claim by id; each indexed claim is a copy that also carries its topic id."""
    claims: dict[str, dict] = {}
    errors: list[str] = []
    for topic in topics.values():
        for claim in topic.get("claims") or []:
            if not isinstance(claim, dict) or not claim.get("id"):
                errors.append(f"topic '{topic['id']}': claim without id")
            elif claim["id"] in claims:
                errors.append(f"duplicate claim id '{claim['id']}'")
            else:
                claims[claim["id"]] = {**claim, "topic": topic["id"]}
    return claims, errors


def validate_dataset(dataset: Dataset) -> list[str]:
    """Return every rule violation as 'kind id: problem'; empty means the data is sound."""
    errors = list(dataset.errors)
    checks = (
        ("source", dataset.sources, _check_source),
        ("patch", dataset.patches, _check_patch),
        ("topic", dataset.topics, _bind_topic_check(dataset)),
        ("claim", dataset.claims, lambda claim: _check_claim(claim, dataset)),
        ("tip", dataset.tips, lambda tip: _check_tip(tip, dataset)),
        ("control", dataset.controls, _build_reference_check(dataset, game_reference.check_control_binding)),
        ("setting", dataset.settings, _build_reference_check(dataset, game_reference.check_setting)),
        ("cheat", dataset.cheats, _build_reference_check(dataset, game_reference.check_cheat)),
        ("chapter", dataset.chapters, _build_reference_check(dataset, _bind_chapter_check(dataset))),
        ("mission", dataset.missions, _build_reference_check(dataset, _bind_mission_check(dataset))),
        ("ending", dataset.endings, _build_reference_check(dataset, story_reference.check_ending)),
        ("region", dataset.regions, _build_reference_check(dataset, _bind_region_check(dataset))),
        ("anchor", dataset.anchors, location_reference.check_anchor),
        ("location", dataset.locations, _build_reference_check(dataset, _bind_location_check(dataset))),
        ("collectible", dataset.collectibles, _build_reference_check(dataset, _bind_collectible_check(dataset))),
        ("vehicle", dataset.vehicles, _build_reference_check(dataset, _bind_vehicle_check(dataset))),
        ("trophy", dataset.trophies, _build_reference_check(dataset, _bind_trophy_check(dataset))),
        ("guide", dataset.guides, lambda guide: _check_guide(guide, dataset)),
        ("map cell", dataset.map_cells, lambda cell: map_layout.check_map_cell(cell, dataset.regions)),
    )
    for kind, records, check in checks:
        for record_id, record in records.items():
            errors.extend(f"{kind} {record_id}: {problem}" for problem in check(record))
    return [
        *errors,
        *source_checks.check_source_urls(dataset.sources),
        *story_reference.check_chapter_numbers(dataset.chapters),
        *story_reference.check_missable_claims(dataset.claims, dataset.missions),
        *collectible_reference.check_set_totals(dataset.collectibles),
        *guide_reference.check_guide_overlaps(dataset.guides),
        *map_layout.check_map_layout(dataset.map_cells, dataset.regions),
        *fact_chapters.find_names_of_later_records(dataset),
        *hidden_trophies.find_names_in_advice(dataset),
        *russian_text.find_ungrouped_amounts(_list_texts_by_kind(dataset)),
        *_check_topic_order(dataset.topics),
    ]


def _check_topic_order(topics: dict[str, dict]) -> list[str]:
    """Two topics of one group with one order would fall back to id order, which the owner did not choose."""
    seen: dict[tuple[str, int], str] = {}
    problems = []
    for topic_id, topic in topics.items():
        if not is_whole_number(topic.get("order")):
            continue
        key = (str(topic.get("group")), topic["order"])
        if key in seen:
            problems.append(f"topic {topic_id}: order {key[1]} is taken by '{seen[key]}' in group {key[0]}")
        seen.setdefault(key, topic_id)
    return problems


def _list_texts_by_kind(dataset: Dataset) -> dict[str, dict[str, dict]]:
    """Every record kind with bilingual text: a source has only an English name, and a topic's claims come once."""
    kinds = {folder.kind: getattr(dataset, folder.field_name) for folder in RECORD_FOLDERS if folder.kind != "source"}
    return {**kinds, "claim": dataset.claims}


def _check_source(source: dict) -> list[str]:
    problems = []
    for key in ("name", "url"):
        if not source.get(key):
            problems.append(f"missing {key}")
    # The site of a source decides its independence, and an address without a scheme has no site to read.
    if source.get("url") and not _is_web_address(source["url"]):
        problems.append(f"url must start with {HTTPS_PREFIX}")
    if source.get("tier") not in TIERS:
        problems.append(f"tier must be one of {TIERS}")
    if source.get("kind") not in SOURCE_KINDS:
        problems.append(f"kind must be one of {SOURCE_KINDS}")
    if not _is_date(source.get("accessed_at")):
        problems.append("accessed_at must be a date")
    if source.get("kind") == "video" and not source.get("timecode"):
        problems.append("video source needs a timecode")
    return problems


def _check_patch(patch: dict) -> list[str]:
    problems = []
    if not patch.get("title_update") and not patch.get("console_build"):
        problems.append("needs title_update or console_build")
    for key in ("title_update", "console_build"):
        # Unquoted, YAML reads 1.10 as the number 1.1, so a patch name must be written as text.
        if key in patch and not isinstance(patch[key], str):
            problems.append(f"{key} must be quoted text")
    if "notes_url" in patch and not _is_web_address(patch["notes_url"]):
        problems.append(f"notes_url must start with {HTTPS_PREFIX}")
    if not _is_date(patch.get("released_at")):
        problems.append("released_at must be a date")
    return problems


def _check_topic(topic: dict) -> list[str]:
    problems = check_bilingual_text(topic, "title")
    if topic.get("group") not in TOPIC_GROUPS:
        problems.append(f"group must be one of {TOPIC_GROUPS}")
    if topic.get("id") in RESERVED_PAGE_NAMES:
        problems.append(f"topic id '{topic['id']}' is taken by a built manual page")
    if not is_whole_number(topic.get("order")) or topic["order"] < 1:
        problems.append("order must be a positive whole number")
    return [*problems, *_check_spoiler_and_chapter(topic), *topic_sections.check_topic_sections(topic)]


def _check_spoiler_and_chapter(record: dict) -> list[str]:
    problems = check_spoiler_level(record)
    if not is_whole_number(record.get("chapter_min")):
        problems.append("chapter_min must be a number")
    return problems


def _check_claim(claim: dict, dataset: Dataset) -> list[str]:
    topic = dataset.topics.get(claim.get("topic"), {})
    return [
        *_check_claim_fields(claim, dataset.patches),
        *_check_claim_sources(claim, dataset.sources),
        *fact_chapters.check_fact_chapter(claim, topic, claim.get("spoiler")),
    ]


def _check_claim_fields(claim: dict, patches: dict[str, dict]) -> list[str]:
    problems = check_bilingual_text(claim, "statement")
    if claim.get("status") not in STATUSES:
        problems.append(f"status must be one of {STATUSES}")
    if claim.get("confidence") not in CONFIDENCES:
        problems.append(f"confidence must be one of {CONFIDENCES}")
    problems.extend(check_spoiler_level(claim))
    platforms = claim.get("platforms") or []
    if not platforms or any(platform not in PLATFORMS for platform in platforms):
        problems.append(f"platforms must be a non-empty subset of {PLATFORMS}")
    if claim.get("patch_checked") not in patches:
        problems.append(f"unknown patch '{claim.get('patch_checked')}'")
    if not _is_date(claim.get("checked_at")):
        problems.append("checked_at must be a date")
    return [*problems, *check_optional_flag(claim, "missable")]


def _check_claim_sources(claim: dict, sources: dict[str, dict]) -> list[str]:
    resolved, problems = _resolve_sources(claim.get("sources"), sources)
    if not resolved:
        problems.append("needs at least one source")
    return [*problems, *_check_status_rules(claim, resolved, sources)]


def _resolve_sources(refs: object, sources: dict[str, dict]) -> tuple[list[dict], list[str]]:
    resolved, problems = [], []
    for ref in refs or []:
        source_id = ref.get("source") if isinstance(ref, dict) else None
        if source_id not in sources:
            problems.append(f"unknown source '{source_id}'")
            continue
        if not ref.get("note"):
            problems.append(f"source '{source_id}' has no note")
        resolved.append(sources[source_id])
    return resolved, problems


def _check_status_rules(claim: dict, resolved: list[dict], sources: dict[str, dict]) -> list[str]:
    problems = []
    status = claim.get("status")
    if status == ClaimStatus.VERIFIED:
        problems.extend(_check_verified_rules(claim, resolved))
    elif status == ClaimStatus.DISPUTED and not claim.get("variants"):
        problems.append("disputed needs at least one variant")
    problems.extend(_check_variants(claim, sources))
    problems.extend(_check_confidence_ceiling(claim, resolved))
    return problems


def _check_verified_rules(claim: dict, resolved: list[dict]) -> list[str]:
    problems = _check_verified_sources(claim, resolved)
    if claim.get("variants"):
        problems.append("verified cannot have variants; use disputed")
    return problems


def _check_verified_sources(claim: dict, resolved: list[dict]) -> list[str]:
    if any(_is_rockstar_patch_notes(source) for source in resolved):
        return []
    problems = _check_independent_sources(claim, resolved)
    if problems and any(_is_rockstar_statement(source) for source in resolved):
        return [] if _names_speaker(claim) else [f"verified on Rockstar's words alone must name {STATEMENT_SPEAKER}"]
    return problems


def _check_independent_sources(claim: dict, resolved: list[dict]) -> list[str]:
    if _count_origins(resolved) < MIN_ORIGINS_WITH_STRONG_SOURCE:
        return ["verified needs two independent sources"]
    if not any(_is_strong_source(source) for source in resolved):
        return _check_verified_without_strong_source(claim, resolved)
    return []


def _count_origins(sources: list[dict]) -> int:
    """Sources sharing any origin key are one source, so linked keys are merged into groups before counting."""
    groups: list[set[str]] = []
    for source in sources:
        keys = _list_origin_keys(source)
        linked = [group for group in groups if group & keys]
        unlinked = [group for group in groups if not group & keys]
        groups = [*unlinked, keys.union(*linked)]
    return len(groups)


def _list_origin_keys(source: dict) -> set[str]:
    """Two pages retelling the same original count as one source, and so do two pages of one site without origin."""
    if source.get("origin"):
        return {source["origin"]}
    url = source.get("url")
    site = _read_site(url) if _is_web_address(url) else ""
    return {source["id"], site} if site else {source["id"]}


def _is_web_address(value: object) -> bool:
    return isinstance(value, str) and value.startswith(HTTPS_PREFIX)


def _read_site(url: str) -> str:
    host = urlsplit(url).hostname or ""
    return host.removeprefix(WWW_PREFIX)


def _is_rockstar_patch_notes(source: dict) -> bool:
    return source.get("kind") == PATCH_NOTES_KIND and source.get("tier") == OFFICIAL_TIER


def _is_rockstar_statement(source: dict) -> bool:
    return source.get("kind") == STATEMENT_KIND and source.get("tier") == OFFICIAL_TIER


def _names_speaker(claim: dict) -> bool:
    statement = claim.get("statement")
    if not isinstance(statement, dict):
        return False
    return all(STATEMENT_SPEAKER in str(statement.get(lang, "")) for lang in LANGUAGES)


def _is_strong_source(source: dict) -> bool:
    return source.get("tier") in STRONG_TIERS or source.get("kind") in STRONG_KINDS


def _check_verified_without_strong_source(claim: dict, resolved: list[dict]) -> list[str]:
    subject = "verified without a tier A or B source or a recording of the game"
    if not _has_fan_db_backing(resolved):
        return [f"{subject} needs three independent sources, two of them tier C"]
    if claim.get("confidence") != CONFIDENCE_WITHOUT_STRONG_SOURCE:
        return [f"{subject} must have confidence {CONFIDENCE_WITHOUT_STRONG_SOURCE}"]
    return []


def _has_fan_db_backing(sources: list[dict]) -> bool:
    fan_dbs = [source for source in sources if source.get("tier") == FAN_DB_TIER]
    has_enough_origins = _count_origins(sources) >= MIN_ORIGINS_WITHOUT_STRONG_SOURCE
    return has_enough_origins and _count_origins(fan_dbs) >= MIN_FAN_DB_ORIGINS


def _check_variants(claim: dict, sources: dict[str, dict]) -> list[str]:
    """Checked under any status: an unverified claim keeps the other version until it is settled."""
    problems = []
    for number, variant in enumerate(claim.get("variants") or [], start=1):
        if not has_both_languages(variant.get("statement")):
            problems.append(f"variant {number} needs statement.ru and statement.en")
        variant_sources, variant_problems = _resolve_sources(variant.get("sources"), sources)
        problems.extend(f"variant {number}: {problem}" for problem in variant_problems)
        if not variant_sources:
            problems.append(f"variant {number} needs a source")
    return problems


def _check_confidence_ceiling(claim: dict, resolved: list[dict]) -> list[str]:
    has_official_source = any(source.get("tier") == OFFICIAL_TIER for source in resolved)
    if claim.get("confidence") == Confidence.HIGH and not has_official_source:
        return ["confidence high needs a tier A source"]
    return []


def _check_tip(tip: dict, dataset: Dataset) -> list[str]:
    problems = check_bilingual_text(tip, "advice")
    if tip.get("topic") not in dataset.topics:
        problems.append(f"unknown topic '{tip.get('topic')}'")
    else:
        topic = dataset.topics[tip["topic"]]
        problems.extend(_check_tip_spoiler(tip, topic, dataset.claims))
        problems.extend(fact_chapters.check_fact_chapter(tip, topic, read_tip_spoiler(tip, topic)))
        problems.extend(fact_chapters.check_chapter_covers_claims(tip, topic, tip.get("based_on") or [], dataset))
    return [*problems, *_check_claim_references(tip.get("based_on"), "based_on", dataset.claims)]


def _check_tip_spoiler(tip: dict, topic: dict, claims: dict[str, dict]) -> list[str]:
    """A tip may be less of a spoiler than its topic, never less than the claims it retells.

    A tip without its own level takes its topic's, as the bundle does, so that level is held to the same rule.
    """
    own_level_problems = check_spoiler_level(tip) if "spoiler" in tip else []
    if own_level_problems:
        return own_level_problems
    # The topic check already reports a topic without a valid level.
    return check_spoiler_covers_claims(read_tip_spoiler(tip, topic), tip.get("based_on") or [], claims)


def _check_guide(guide: dict, dataset: Dataset) -> list[str]:
    """A guide is held to its topic and claims like a tip, but always states its own spoiler level and chapter."""
    problems = [*guide_reference.check_guide(guide, dataset), *_check_spoiler_and_chapter(guide)]
    if guide.get("topic") not in dataset.topics:
        return [*problems, f"unknown topic '{guide.get('topic')}'"]
    topic = dataset.topics[guide["topic"]]
    claim_ids = guide_reference.list_guide_claim_ids(guide)
    return [
        *problems,
        *check_spoiler_covers_claims(guide.get("spoiler"), claim_ids, dataset.claims),
        *fact_chapters.check_fact_chapter(guide, topic, guide.get("spoiler")),
        *fact_chapters.check_chapter_covers_claims(guide, topic, claim_ids, dataset),
    ]


def _build_reference_check(
    dataset: Dataset, check_own_fields: Callable[[dict], list[str]]
) -> Callable[[dict], list[str]]:
    """Add the claim, spoiler and chapter checks every reference record shares to its kind's own checks."""

    def check_reference_record(record: dict) -> list[str]:
        claim_problems = _check_claim_references(record.get("claims"), "claims", dataset.claims)
        common_title = check_optional_flag(record, fact_chapters.COMMON_TITLE_FLAG)
        return [*claim_problems, *_check_spoiler_and_chapter(record), *common_title, *check_own_fields(record)]

    return check_reference_record


def _bind_topic_check(dataset: Dataset) -> Callable[[dict], list[str]]:
    return lambda topic: [*_check_topic(topic), *story_reference.check_topic_chapter(topic, dataset.chapters)]


def _bind_chapter_check(dataset: Dataset) -> Callable[[dict], list[str]]:
    return lambda chapter: story_reference.check_chapter(chapter, dataset.missions)


def _bind_mission_check(dataset: Dataset) -> Callable[[dict], list[str]]:
    return lambda mission: story_reference.check_mission(mission, dataset.chapters, dataset.missions)


def _bind_region_check(dataset: Dataset) -> Callable[[dict], list[str]]:
    return lambda region: region_reference.check_region(region, dataset.regions, dataset.chapters)


def _bind_location_check(dataset: Dataset) -> Callable[[dict], list[str]]:
    return lambda location: location_reference.check_location(location, dataset)


def _bind_collectible_check(dataset: Dataset) -> Callable[[dict], list[str]]:
    return lambda collectible: collectible_reference.check_collectible(
        collectible, dataset.collectibles, dataset.chapters
    )


def _bind_vehicle_check(dataset: Dataset) -> Callable[[dict], list[str]]:
    return lambda vehicle: vehicle_reference.check_vehicle(vehicle, dataset.chapters)


def _bind_trophy_check(dataset: Dataset) -> Callable[[dict], list[str]]:
    return lambda trophy: trophy_reference.check_trophy(trophy, dataset.missions, dataset.chapters)


def _check_claim_references(claim_ids: list[str] | None, field_name: str, claims: dict[str, dict]) -> list[str]:
    if not claim_ids:
        return [f"needs {field_name}"]
    return [f"unknown claim '{claim_id}'" for claim_id in claim_ids if claim_id not in claims]


# The app shows a data date as a day, so only a plain ISO day passes: no time of day and no compact 20261208 form.
def _is_date(value: object) -> bool:
    if isinstance(value, dt.datetime):
        return False
    if isinstance(value, dt.date):
        return True
    if not ISO_DAY_PATTERN.fullmatch(str(value)):
        return False
    try:
        dt.date.fromisoformat(str(value))
    except ValueError:
        return False
    return True


def print_data_errors(errors: list[str], product: str) -> None:
    """Print every data error and say that the product was not built, for the scripts that build from data/."""
    for error in errors:
        print(f"ERROR {error}")
    print(f"{product} not built: fix the data first.")


def select_shown_records(
    records_with_claims: list[tuple[dict, list[str]]], claims: dict[str, dict]
) -> list[ShownRecord]:
    """Pair every record with its visibility and drop the hidden ones, keeping the order."""
    states = [(record, classify_visibility_by_claims(claim_ids, claims)) for record, claim_ids in records_with_claims]
    return [(record, state) for record, state in states if state != RecordVisibility.HIDDEN]


def select_shown_reference_records(records: Iterable[dict], claims: dict[str, dict]) -> list[ShownRecord]:
    """The shown ones of reference records, each resting on its own list of claims."""
    return select_shown_records([(record, record.get("claims", [])) for record in records], claims)


def select_shown_tips(tips: Iterable[dict], claims: dict[str, dict]) -> list[ShownRecord]:
    """The shown ones of the tips, each resting on the claims it is based on."""
    return select_shown_records([(tip, tip["based_on"]) for tip in tips], claims)


def classify_visibility_by_claims(claim_ids: list[str], claims: dict[str, dict]) -> RecordVisibility:
    """A tip or a reference record is as visible as the weakest claim it rests on."""
    if not claim_ids or any(claim_id not in claims for claim_id in claim_ids):
        return RecordVisibility.HIDDEN
    statuses = {claims[claim_id]["status"] for claim_id in claim_ids}
    if statuses - set(PUBLISHABLE):
        return RecordVisibility.HIDDEN
    return RecordVisibility.CAVEAT if ClaimStatus.DISPUTED in statuses else RecordVisibility.PUBLISHED


def count_claims_by_status(dataset: Dataset) -> dict[str, int]:
    counts = {status: 0 for status in STATUSES}
    for claim in dataset.claims.values():
        if claim.get("status") in counts:
            counts[claim["status"]] += 1
    return counts
