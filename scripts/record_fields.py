"""Field checks shared by every kind of record in data/."""

from __future__ import annotations

# Spoiler levels from the scale in docs/research/04-data-model.md: 0 safe, 3 endings.
SPOILER_RANGE = range(0, 4)
# Levels 0 and 1 show in every spoiler mode, as in the app's rule (classifyFactVisibility).
MAX_OPEN_SPOILER = 1
# Languages of every bilingual text field, in the order the manual and the bundle are built.
LANGUAGES = ("ru", "en")


def has_both_languages(text: object) -> bool:
    """True when a bilingual field carries a non-empty text in every language."""
    return isinstance(text, dict) and all(text.get(lang) for lang in LANGUAGES)


def read_patch_name(patch: dict) -> str:
    """Rockstar's title update number, or the console build when Rockstar's notes give no number."""
    return patch.get("title_update") or patch["console_build"]


def find_latest_patch(patches: list[dict]) -> dict:
    """The latest released patch. Two of one day are ordered by id, so the order of data/ does not decide."""
    return max(patches, key=lambda patch: (str(patch["released_at"]), patch["id"]))


def read_tip_spoiler(tip: dict, topic: dict) -> object:
    """The tip's own level, or its topic's when the data gives none: the check and the bundle read the same value."""
    return tip.get("spoiler", topic.get("spoiler"))


def read_fact_chapter(record: dict, topic: dict) -> object:
    """A fact's or a tip's own chapter_min, or its topic's when it has none: the check and the bundle read the same."""
    return record.get("chapter_min", topic.get("chapter_min"))


def is_spoiler_level(value: object) -> bool:
    """True for 0..3 written as a number, since YAML reads true as a boolean that Python counts as 1."""
    return is_whole_number(value) and value in SPOILER_RANGE


def is_whole_number(value: object) -> bool:
    """True for an int that is not a bool, since YAML reads yes and true as booleans."""
    return isinstance(value, int) and not isinstance(value, bool)


def is_positive_whole_number(value: object) -> bool:
    return is_whole_number(value) and value > 0


def is_list_of_text(value: object) -> bool:
    return isinstance(value, list) and all(isinstance(item, str) for item in value)


def check_bilingual_text(record: dict, field_name: str) -> list[str]:
    """Return a problem when a text field lacks its Russian or English version."""
    return [] if has_both_languages(record.get(field_name)) else [f"needs {field_name}.ru and {field_name}.en"]


def check_spoiler_level(record: dict) -> list[str]:
    """Return a problem when the spoiler field is not one of the levels."""
    if is_spoiler_level(record.get("spoiler")):
        return []
    return [f"spoiler must be {SPOILER_RANGE[0]}..{SPOILER_RANGE[-1]}"]


def check_spoiler_covers_claims(level: object, claim_ids: list[str], claims: dict[str, dict]) -> list[str]:
    """Return a problem when a record that retells claims has a level below theirs. A wrong level is not its concern."""
    if not is_spoiler_level(level):
        return []
    claim_levels = [claims[claim_id].get("spoiler") for claim_id in claim_ids if claim_id in claims]
    highest_level = max((claim_level for claim_level in claim_levels if is_spoiler_level(claim_level)), default=level)
    if level < highest_level:
        return [f"spoiler {level} is below spoiler {highest_level} of its claims"]
    return []


def check_known_chapter(record: dict, field_name: str, chapters: dict[str, dict]) -> list[str]:
    """Return a problem when an optional chapter field names no chapter record."""
    chapter_id = record.get(field_name)
    if chapter_id is None or chapter_id in chapters:
        return []
    return [f"unknown chapter '{chapter_id}' in {field_name}"]


def check_menu_path(record: dict, field_name: str) -> list[str]:
    path = record.get(field_name)
    if isinstance(path, list) and path and all(isinstance(item, str) and item for item in path):
        return []
    return [f"{field_name} must be a non-empty list of menu items"]


def check_required_flag(record: dict, field_name: str) -> list[str]:
    """Return a problem when a yes-or-no field is missing or holds anything but true or false."""
    return [] if isinstance(record.get(field_name), bool) else [f"{field_name} must be true or false"]


def check_optional_flag(record: dict, field_name: str) -> list[str]:
    return check_required_flag(record, field_name) if field_name in record else []
