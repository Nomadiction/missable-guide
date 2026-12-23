"""Vocabulary and field checks of the PS5 trophies the data states something concrete about.

The claims, spoiler and chapter of a trophy are checked by datamodel, the same way for every kind.
"""

from __future__ import annotations

from record_fields import check_bilingual_text, check_optional_flag, is_whole_number

# Trophy grades of the PS5, from the most common to the one for the whole list.
TROPHY_GRADES = ("bronze", "silver", "gold", "platinum")
# File name of the page, since "trophies" is already the id of the trophies topic.
TROPHIES_PAGE_NAME = "trophy-list"


def check_trophy(trophy: dict, missions: dict[str, dict], chapters: dict[str, dict]) -> list[str]:
    """Return the problems of a trophy's own fields and of its links to missions."""
    problems = check_bilingual_text(trophy, "title")
    if trophy.get("grade") not in TROPHY_GRADES:
        problems.append(f"grade must be one of {TROPHY_GRADES}")
    return [*problems, *check_optional_flag(trophy, "hidden"), *_check_missions(trophy, missions, chapters)]


def _check_missions(trophy: dict, missions: dict[str, dict], chapters: dict[str, dict]) -> list[str]:
    """A trophy shown before the chapter of its mission would name that mission ahead of the player."""
    linked = trophy.get("missions", [])
    if not isinstance(linked, list):
        return ["missions must be a list of mission ids"]
    if not all(isinstance(mission_id, str) for mission_id in linked):
        return ["missions must be a list of mission ids"]
    problems = [f"unknown mission {mission_id}" for mission_id in linked if mission_id not in missions]
    chapter_min = trophy.get("chapter_min")
    for mission_id in linked:
        mission_chapter = missions.get(mission_id, {}).get("chapter")
        number = chapters.get(mission_chapter, {}).get("number")
        if is_whole_number(chapter_min) and number is not None and chapter_min < number:
            problems.append(f"chapter_min {chapter_min} comes before chapter {number} of mission {mission_id}")
    return problems
