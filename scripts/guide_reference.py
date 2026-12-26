"""Rules of the guides, the detailed cards: what to do step by step, where, until when and what if it is missed.

A guide is a set of lines, each a text with the claims it rests on. The topic, spoiler and chapter of a guide are
checked by datamodel, the same way as for a tip.
"""

from __future__ import annotations

from collections import Counter
from typing import NamedTuple

from fact_dataset import PUBLISHABLE, Dataset
from record_fields import LANGUAGES, check_bilingual_text, is_list_of_text, is_whole_number

# File name of the page, written next to the topic pages, so no topic may take it.
GUIDES_PAGE_NAME = "guides"
# Numbers a step may carry: the app keeps done steps as bits of one number, and JavaScript shifts signed 32-bit ones.
STEP_NUMBERS = range(1, 31)
# Lines a guide leaves out when the sources are silent. The steps are the only line every guide has.
OPTIONAL_LINES = ("reward", "why", "where", "when", "if_missed", "tip")
# Lines that answer the questions of every card, so the coverage report names the guides without them.
EXPECTED_LINES = ("where", "when", "if_missed")
CLAIMS_KEY = "claims"
# Keys any line may have.
LINE_KEYS = (*LANGUAGES, CLAIMS_KEY)
STEP_KEYS = ("n", *LINE_KEYS)
GUIDE_KEYS = ("id", "topic", "title", "steps", *OPTIONAL_LINES, "mark", "covers", "spoiler", "chapter_min")


class LineLink(NamedTuple):
    """The key a line names another record under and the Dataset field that holds such records."""

    key: str
    dataset_field: str


# The key of a mission a guide is done inside.
INSIDE_MISSION = "during"
# Lines that may point at a record: the point on the map, and the mission that is the deadline, the only time for it or
# the one that opens it.
LINE_LINKS = {
    "where": (LineLink("location", "locations"),),
    "when": (LineLink("before", "missions"), LineLink(INSIDE_MISSION, "missions"), LineLink("after", "missions")),
}


class MarkKind(NamedTuple):
    """Where covers lists the ids of a kind of done mark and the Dataset field that holds its records."""

    covers_key: str
    dataset_field: str


# Key of a mark that is the tick of a fact, stored in one value with the ticks of missable facts.
FACT_MARK = "fact"
# Done marks the app already keeps, by the key a guide's mark names them under.
MARK_KINDS = {FACT_MARK: MarkKind("facts", "claims"), "mission": MarkKind("missions", "missions")}
COVERS_KEYS = tuple(kind.covers_key for kind in MARK_KINDS.values())


class GuideMark(NamedTuple):
    """The done mark of a guide: the key of MARK_KINDS it is kept under and the id of the fact or mission."""

    kind: str
    record_id: str


def check_guide(guide: dict, dataset: Dataset) -> list[str]:
    """Return the problems of a guide's own lines, steps, links, mark and covers."""
    return [
        *_find_unknown_keys(guide, GUIDE_KEYS, "the guide"),
        *check_bilingual_text(guide, "title"),
        *_check_step_numbers(guide.get("steps")),
        *(problem for name, line in _name_lines(guide) for problem in _check_line(name, line, dataset)),
        *_check_mark(guide, dataset),
        *_check_covers(guide.get("covers", {}), dataset),
    ]


def check_guide_overlaps(guides: dict[str, dict]) -> list[str]:
    """Return a line per fact or mission two guides cover, their marks included, since a mark is always covered."""
    owners: dict[tuple[str, str], str] = {}
    problems = []
    for guide_id, guide in guides.items():
        for covers_key, record_ids in collect_covered_ids(guide).items():
            for record_id in record_ids:
                owner = owners.setdefault((covers_key, record_id), guide_id)
                if owner != guide_id:
                    problems.append(f"guide {guide_id}: '{record_id}' of {covers_key} is already in guide {owner}")
    return problems


def collect_guides_with_claims(guides: dict[str, dict]) -> dict[str, dict]:
    """Copies of the guides that also list every claim of their lines, the way each reference record lists its own."""
    return {guide_id: {**guide, CLAIMS_KEY: list_guide_claim_ids(guide)} for guide_id, guide in guides.items()}


def list_guide_claim_ids(guide: dict) -> list[str]:
    """The claims of every line, each once, the steps' first."""
    claim_ids = (claim_id for line in list_guide_lines(guide) for claim_id in _read_ids(line, CLAIMS_KEY))
    return list(dict.fromkeys(claim_ids))


def list_guide_lines(guide: dict) -> list[dict]:
    """The steps, then the optional lines the guide has. A line of a wrong shape is left to check_guide to report."""
    return [line for _, line in _name_lines(guide) if isinstance(line, dict)]


def read_mark(guide: dict) -> GuideMark | None:
    """The guide's done mark, None when it does not name exactly one fact or mission, which check_guide reports."""
    mark = guide.get("mark")
    if not isinstance(mark, dict):
        return None
    marks = [GuideMark(kind, mark[kind]) for kind in MARK_KINDS if kind in mark]
    return marks[0] if len(marks) == 1 and isinstance(marks[0].record_id, str) else None


def collect_covered_ids(guide: dict) -> dict[str, list[str]]:
    """Ids of the facts and missions the guide stands for in the lists of the app, its own mark first."""
    covers = guide.get("covers")
    mark = read_mark(guide)
    covered = {}
    for name, kind in MARK_KINDS.items():
        marked_ids = [mark.record_id] if mark and mark.kind == name else []
        listed_ids = _read_ids(covers, kind.covers_key) if isinstance(covers, dict) else []
        covered[kind.covers_key] = list(dict.fromkeys([*marked_ids, *listed_ids]))
    return covered


def _name_lines(guide: dict) -> list[tuple[str, object]]:
    """Every line with the name a report calls it by, a step by its number."""
    steps = guide.get("steps")
    named_steps = [(_name_step(step), step) for step in steps] if isinstance(steps, list) else []
    return [*named_steps, *((name, guide[name]) for name in OPTIONAL_LINES if name in guide)]


def _name_step(step: object) -> str:
    return f"step {step.get('n')}" if isinstance(step, dict) else "step"


def _check_step_numbers(steps: object) -> list[str]:
    """A step's number is the player's mark of it, so two steps of a guide may not share one."""
    if not isinstance(steps, list) or not steps:
        return ["needs at least one step"]
    numbers = [step.get("n") for step in steps if isinstance(step, dict)]
    counts = Counter(number for number in numbers if is_step_number(number))
    return [
        *(
            f"step n must be a whole number {STEP_NUMBERS[0]}..{STEP_NUMBERS[-1]}, not {number!r}"
            for number in numbers
            if not is_step_number(number)
        ),
        *(f"step n {number} is used {count} times" for number, count in counts.items() if count > 1),
    ]


def is_step_number(value: object) -> bool:
    return is_whole_number(value) and value in STEP_NUMBERS


def _check_line(name: str, line: object, dataset: Dataset) -> list[str]:
    if not isinstance(line, dict):
        return [f"{name} must hold {', '.join(LINE_KEYS)}"]
    problems = _find_unknown_keys(line, _list_line_keys(name), name)
    if not all(isinstance(line.get(lang), str) and line[lang] for lang in LANGUAGES):
        problems.append(f"{name} needs a text in {' and '.join(LANGUAGES)}")
    return [*problems, *_check_line_claims(name, line, dataset.claims), *_check_line_links(name, line, dataset)]


def _list_line_keys(name: str) -> tuple[str, ...]:
    if name in OPTIONAL_LINES:
        return (*LINE_KEYS, *(link.key for link in LINE_LINKS.get(name, ())))
    return STEP_KEYS


def _check_line_claims(name: str, line: dict, claims: dict[str, dict]) -> list[str]:
    """A claim players do not see would hide the whole card, so it is an error here and not a card that waits."""
    if not line.get(CLAIMS_KEY) or not is_list_of_text(line[CLAIMS_KEY]):
        return [f"{name} needs a list of claims"]
    problems = []
    for claim_id in line[CLAIMS_KEY]:
        if claim_id not in claims:
            problems.append(f"{name} names unknown claim '{claim_id}'")
        elif claims[claim_id].get("status") not in PUBLISHABLE:
            problems.append(f"{name} rests on claim '{claim_id}', which is {claims[claim_id].get('status')}")
    return problems


def list_named_links(name: str, line: dict) -> list[LineLink]:
    """The links of a line that it has filled in."""
    return [link for link in LINE_LINKS.get(name, ()) if link.key in line]


def _check_line_links(name: str, line: dict, dataset: Dataset) -> list[str]:
    links = list_named_links(name, line)
    problems = []
    others = [link.key for link in links if link.key != INSIDE_MISSION]
    if INSIDE_MISSION in line and others:
        problems.append(f"{name} names both {INSIDE_MISSION} and {' and '.join(others)}, the first says it all")
    for link in links:
        records = getattr(dataset, link.dataset_field)
        problems.extend(_find_unknown_ids([line[link.key]], records, f"{name}.{link.key}"))
    return problems


def _check_mark(guide: dict, dataset: Dataset) -> list[str]:
    mark = read_mark(guide)
    if mark is None:
        return [f"mark must name exactly one {' or '.join(MARK_KINDS)}"]
    records = getattr(dataset, MARK_KINDS[mark.kind].dataset_field)
    return [
        *_find_unknown_keys(guide["mark"], tuple(MARK_KINDS), "mark"),
        *_find_unknown_ids([mark.record_id], records, f"mark.{mark.kind}"),
    ]


def _check_covers(covers: object, dataset: Dataset) -> list[str]:
    if not isinstance(covers, dict):
        return [f"covers must hold lists {' and '.join(COVERS_KEYS)}"]
    problems = _find_unknown_keys(covers, COVERS_KEYS, "covers")
    for kind in MARK_KINDS.values():
        place = f"covers.{kind.covers_key}"
        if not is_list_of_text(covers.get(kind.covers_key, [])):
            problems.append(f"{place} must be a list of ids")
        records = getattr(dataset, kind.dataset_field)
        problems.extend(_find_unknown_ids(_read_ids(covers, kind.covers_key), records, place))
    return problems


def _find_unknown_keys(record: dict, known_keys: tuple[str, ...], place: str) -> list[str]:
    """A mistyped optional key would drop its line from the card without a trace."""
    return [f"unknown key '{key}' in {place}" for key in record if key not in known_keys]


def _find_unknown_ids(record_ids: list, records: dict[str, dict], place: str) -> list[str]:
    return [
        f"{place} names unknown '{record_id}'"
        for record_id in record_ids
        if not isinstance(record_id, str) or record_id not in records
    ]


def _read_ids(record: dict, key: str) -> list[str]:
    """The ids under a key, none when it is missing or of a wrong shape, which the checks report."""
    return record[key] if is_list_of_text(record.get(key)) else []
