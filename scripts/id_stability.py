"""Stability of the released ids of missions, collectibles, map points, guides and facts the app keeps progress under.

Once an id is released, players have progress marks under it, so it may leave data/ only with a recorded
replacement that the app moves the marks to.
"""

from __future__ import annotations

import json
from collections.abc import Callable
from pathlib import Path

import yaml

import datamodel
import step_stability
from card_badges import is_fact_missable, link_records_to_claims
from compact_json import COMPACT_SEPARATORS
from fact_dataset import Dataset
from guide_reference import FACT_MARK, read_mark
from record_fields import is_list_of_text

# File of the released ids, kept in the repository because the previous build's manifest is not.
REGISTRY_FILE_NAME = "released_ids.yaml"
# Record kinds whose released ids are tracked, as the registry names them.
TRACKED_KINDS = ("missions", "collectibles", "locations", "guides", "facts")
# Kinds whose Dataset field has another name.
DATASET_FIELDS = {"facts": "claims"}
# Key of the list of replacements {kind, old, new} in the registry.
REPLACEMENTS_KEY = "replacements"
# Fields every replacement carries, all of them text.
REPLACEMENT_FIELDS = ("kind", "old", "new")
# Characters one CloudStorage value holds. The app keeps every done id of one kind in one value, and those of the kinds
# below in up to this many: LOCATIONS_MAX_PARTS, FACTS_MAX_PARTS and STEPS_MAX_PARTS of
# project/src/libs/progress/constants/progressKey.ts.
CLOUD_VALUE_LIMIT = 4096
MAP_POINT_PARTS = 4
MARKABLE_FACT_PARTS = 2
GUIDE_STEP_PARTS = 2
# The number of parts as the app adds it to the steps, PART_COUNT_KEY of project/src/libs/progress/createCountStore.ts.
# In a list of ids it is shorter.
PART_COUNT_ENTRY = ',"_parts":2'
# Two brackets of a list and a comma.
PART_PUNCTUATION = 3
# Header of the registry, so whoever opens it knows the file is rewritten by a script and what to add by hand.
REGISTRY_HEADER = (
    "# Id, выпущенные в приложении: по ним у игроков хранятся отметки прогресса. Списки дописывает\n"
    "# scripts/record_release.py при выпуске и переписывает файл целиком, так что комментарии внутри теряются.\n"
    "# Если id пришлось переименовать или удалить, впишите замену в\n"
    "# replacements: {kind: missions, old: старый-id, new: новый-id}.\n"
    "# В guide_steps лежат номера выпущенных шагов с их английским текстом. Если шаг переписан другими словами, а\n"
    "# действие то же, впишите новый текст сюда. null значит, что шага больше нет и номер занимать нельзя.\n"
)


def read_registry(data_dir: Path) -> tuple[dict, list[str]]:
    """Return the registry of released ids and a line per problem in it; both empty before the first release.

    Replacements are written by hand, so a typo in the file is reported like an error in data/, not raised.
    """
    path = data_dir / REGISTRY_FILE_NAME
    if not path.exists():
        return {}, []
    try:
        registry = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    except (yaml.YAMLError, UnicodeDecodeError) as error:
        return {}, [datamodel.describe_read_error(path, error)]
    errors = _check_registry_shape(registry)
    return ({}, errors) if errors else (registry, [])


def check_released_ids(registry: dict, dataset: Dataset) -> list[str]:
    """Return a line per released id gone without a replacement, per bad replacement and per step with another action.

    The registry must come from read_registry without errors.
    """
    current = _collect_known_ids(dataset)
    replacements = registry.get(REPLACEMENTS_KEY, [])
    replaced = {(replacement["kind"], replacement["old"]) for replacement in replacements}
    return [
        *_find_ids_gone_without_replacement(registry, current, replaced),
        *_find_replacements_pointing_nowhere(replacements, current),
        *_find_replacements_of_current_ids(replacements, current),
        *step_stability.check_released_steps(
            registry.get(step_stability.GUIDE_STEPS_KEY, {}), dataset, _build_guide_finder(replacements)
        ),
    ]


def check_mark_storage(dataset: Dataset) -> list[str]:
    """Return a line for each kind of done marks that would not fit the CloudStorage values it is kept in."""
    return [
        *_check_mark_size("missions", list(dataset.missions)),
        *_check_mark_size("missable and guide facts", _collect_markable_fact_ids(dataset), MARKABLE_FACT_PARTS),
        *_check_mark_size("map points", list(dataset.locations), MAP_POINT_PARTS),
        *_check_mark_size("guide steps", _build_full_step_masks(dataset), GUIDE_STEP_PARTS),
    ]


def _collect_markable_fact_ids(dataset: Dataset) -> list[str]:
    """A fact gets a tick in the app when it is missable or is the done mark of a guide."""
    linked = link_records_to_claims(
        list(dataset.missions.values()), list(dataset.collectibles.values()), dataset.chapters
    )
    missable_ids = [
        claim_id for claim_id, claim in dataset.claims.items() if is_fact_missable(claim, linked.get(claim_id, []))
    ]
    guide_marks = [read_mark(guide) for guide in dataset.guides.values()]
    return list(dict.fromkeys([*missable_ids, *(mark.record_id for mark in guide_marks if mark.kind == FACT_MARK)]))


def _build_full_step_masks(dataset: Dataset) -> dict[str, int]:
    """The largest value the app may store: every guide with every step done, step n as bit n - 1."""
    return {
        guide_id: sum(1 << (step["n"] - 1) for step in guide["steps"]) for guide_id, guide in dataset.guides.items()
    }


def _check_mark_size(subject: str, marks: list[str] | dict[str, int], parts: int = 1) -> list[str]:
    size = _measure_stored(marks)
    capacity = CLOUD_VALUE_LIMIT
    if parts > 1:
        # A mark stays whole in its part, so a part may end short by the longest mark with its comma and the brackets.
        longest = max(_measure_each_mark(marks), default=0)
        capacity = max(capacity, parts * (CLOUD_VALUE_LIMIT - len(PART_COUNT_ENTRY) - longest - PART_PUNCTUATION))
    if size <= capacity:
        return []
    return [
        f"done marks of all {subject} take {size} characters, more than the app keeps for them ({capacity}): "
        "it must split them over more CloudStorage values first"
    ]


def _measure_each_mark(marks: list[str] | dict[str, int]) -> list[int]:
    """Characters of every mark without the brackets: an id, or an id with its colon and number."""
    brackets = 2
    is_numbered = isinstance(marks, dict)
    singles = [{mark: marks[mark]} if is_numbered else [mark] for mark in marks]
    return [_measure_stored(single) - brackets for single in singles]


def _measure_stored(value: object) -> int:
    """Characters of a value as the app stores it, with JSON.stringify."""
    return len(json.dumps(value, ensure_ascii=False, separators=COMPACT_SEPARATORS))


def add_released_ids(registry: dict, dataset: Dataset) -> dict:
    """Return the registry with the current ids appended to each kind, keeping every id released before."""
    updated = dict(registry)
    # Of the facts only those with a tick in the app are recorded: the rest carry no marks and may be renamed freely.
    for kind, ids in {**_collect_known_ids(dataset), "facts": _collect_markable_fact_ids(dataset)}.items():
        released = list(registry.get(kind, []))
        updated[kind] = released + [record_id for record_id in ids if record_id not in released]
    replacements = updated.setdefault(REPLACEMENTS_KEY, [])
    updated[step_stability.GUIDE_STEPS_KEY] = step_stability.add_released_steps(
        registry.get(step_stability.GUIDE_STEPS_KEY, {}), dataset, _build_guide_finder(replacements)
    )
    return updated


def _build_guide_finder(replacements: list[dict]) -> Callable[[str], str]:
    """Return a function from a guide's released id to its id now, the same one when it has no replacement."""
    renamed = [replacement for replacement in replacements if replacement["kind"] == "guides"]
    new_ids = {replacement["old"]: replacement["new"] for replacement in renamed}
    return lambda guide_id: new_ids.get(guide_id, guide_id)


def write_registry(data_dir: Path, registry: dict) -> None:
    """Overwrite the registry file with its header; YAML comments the owner added by hand are lost."""
    text = yaml.safe_dump(registry, allow_unicode=True, sort_keys=False)
    (data_dir / REGISTRY_FILE_NAME).write_text(f"{REGISTRY_HEADER}{text}", encoding="utf-8", newline="\n")


def _collect_known_ids(dataset: Dataset) -> dict[str, list[str]]:
    return {kind: list(getattr(dataset, DATASET_FIELDS.get(kind, kind))) for kind in TRACKED_KINDS}


def _check_registry_shape(registry: object) -> list[str]:
    if not isinstance(registry, dict):
        return [f"{REGISTRY_FILE_NAME}: must map {', '.join(TRACKED_KINDS)} to id lists"]
    known_keys = (*TRACKED_KINDS, REPLACEMENTS_KEY, step_stability.GUIDE_STEPS_KEY)
    unknown_keys = [key for key in registry if key not in known_keys]
    bad_lists = [kind for kind in TRACKED_KINDS if not is_list_of_text(registry.get(kind, []))]
    return [
        *(f"{REGISTRY_FILE_NAME}: unknown key '{key}'" for key in unknown_keys),
        *(f"{REGISTRY_FILE_NAME}: {kind} must be a list of ids" for kind in bad_lists),
        *_check_replacements(registry.get(REPLACEMENTS_KEY, [])),
        *_check_step_registry(registry.get(step_stability.GUIDE_STEPS_KEY, {})),
    ]


def _check_step_registry(steps: object) -> list[str]:
    if step_stability.is_sound_step_registry(steps):
        return []
    return [f"{REGISTRY_FILE_NAME}: {step_stability.GUIDE_STEPS_KEY} must map a guide to its step numbers and texts"]


def _check_replacements(replacements: object) -> list[str]:
    if not isinstance(replacements, list):
        return [f"{REGISTRY_FILE_NAME}: {REPLACEMENTS_KEY} must be a list"]
    return [
        f"{REGISTRY_FILE_NAME}: replacement {number} needs kind, old and new as text, kind one of "
        f"{', '.join(TRACKED_KINDS)}"
        for number, replacement in enumerate(replacements, start=1)
        if not _is_sound_replacement(replacement)
    ]


def _is_sound_replacement(replacement: object) -> bool:
    return (
        isinstance(replacement, dict)
        and all(isinstance(replacement.get(field), str) for field in REPLACEMENT_FIELDS)
        and replacement["kind"] in TRACKED_KINDS
    )


def _find_ids_gone_without_replacement(
    registry: dict, current: dict[str, list[str]], replaced: set[tuple[str, str]]
) -> list[str]:
    return [
        f"released {kind} id '{record_id}' is gone from data/ and has no replacement"
        for kind, ids in current.items()
        for record_id in registry.get(kind, [])
        if record_id not in ids and (kind, record_id) not in replaced
    ]


def _find_replacements_of_current_ids(replacements: list[dict], current: dict[str, list[str]]) -> list[str]:
    """The app moves the marks of an old id to the new one, so a typo naming a live id would move live marks."""
    return [
        f"replacement of {replacement['kind']} id '{replacement['old']}' names an id still in data/"
        for replacement in replacements
        if replacement["old"] in current[replacement["kind"]]
    ]


def _find_replacements_pointing_nowhere(replacements: list[dict], current: dict[str, list[str]]) -> list[str]:
    return [
        f"replacement of {replacement['kind']} id '{replacement['old']}' points to '{replacement['new']}', "
        "which is not in data/"
        for replacement in replacements
        if replacement["new"] not in current[replacement["kind"]]
    ]
