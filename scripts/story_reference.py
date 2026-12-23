"""Vocabularies and field checks of the story records: chapters, missions and endings.

Each check covers the fields of its own kind and the links between story records; the claims,
spoiler and chapter of a record are checked by datamodel, the same way for every kind.
"""

from __future__ import annotations

from record_fields import (
    LANGUAGES,
    SPOILER_RANGE,
    check_bilingual_text,
    check_optional_flag,
    has_both_languages,
    is_whole_number,
)

MISSION_TYPES = ("main", "optional", "stranger", "heist")
PLAYABLE_HEROES = ("jason", "lucia", "both")
# Mission type whose missions come from a stranger, so the record must name who gives them.
STRANGER_TYPE = "stranger"
# closes_when value of a mission that is gone once its own chapter ends.
END_OF_CHAPTER = "end_of_chapter"
# closes_when value of a mission open for a limited time, such as a call that expires.
TIMED_WINDOW = "timed"
# closes_when values that name an event instead of a mission.
CLOSING_EVENTS = (END_OF_CHAPTER, TIMED_WINDOW)
# Endings reveal the finale, the top of the spoiler scale in docs/research/04-data-model.md.
ENDING_SPOILER = SPOILER_RANGE[-1]
# The prologue is chapter 0, so no chapter number is below it.
FIRST_CHAPTER_NUMBER = 0
# File names of the story pages, written next to the topic pages, so no topic may take them.
MISSIONS_PAGE_NAME = "missions"
ENDINGS_PAGE_NAME = "endings"
STORY_PAGE_NAMES = (MISSIONS_PAGE_NAME, ENDINGS_PAGE_NAME)


def check_chapter(chapter: dict, missions: dict[str, dict]) -> list[str]:
    """Return the problems of a chapter's own fields and of its point of no return."""
    problems = _check_title(chapter)
    number = chapter.get("number")
    if not _is_chapter_number(number):
        problems.append(f"number must be a whole number from {FIRST_CHAPTER_NUMBER}")
    point = chapter.get("point_of_no_return")
    if point is not None and missions.get(point, {}).get("chapter") != chapter.get("id"):
        problems.append(f"point_of_no_return '{point}' is not a mission of this chapter")
    return problems


def check_chapter_numbers(chapters: dict[str, dict]) -> list[str]:
    """Return a line per chapter whose number an earlier chapter already took."""
    owners: dict[object, str] = {}
    errors = []
    for chapter_id, chapter in chapters.items():
        number = chapter.get("number")
        if number in owners:
            errors.append(f"chapter {chapter_id}: number {number} is taken by chapter {owners[number]}")
        else:
            owners[number] = chapter_id
    return errors


def check_missable_claims(claims: dict[str, dict], missions: dict[str, dict]) -> list[str]:
    """Return a line per missable claim that names a missable mission and is not among that mission's claims.

    The chapter screen lists missable missions and the missable claims they do not cite, so a claim left out would show
    the same thing to do twice.
    """
    missable_missions = [mission for mission in missions.values() if mission.get("missable") is True]
    return [
        f"mission {mission['id']}: missable claim '{claim_id}' names the mission and is not in its claims"
        for claim_id, claim in claims.items()
        if claim.get("missable") is True
        for mission in missable_missions
        if claim_id not in (mission.get("claims") or []) and _names_record(claim, mission)
    ]


def check_mission(mission: dict, chapters: dict[str, dict], missions: dict[str, dict]) -> list[str]:
    """Return the problems of a mission's own fields and of its links to chapters and other missions."""
    return [
        *_check_title(mission),
        *_check_mission_fields(mission, chapters),
        *_check_closing(mission, chapters, missions),
        *_check_prerequisites(mission, missions),
    ]


def check_topic_chapter(topic: dict, chapters: dict[str, dict]) -> list[str]:
    """Return the problems of a topic's optional link to the chapter it is about.

    The topic opens with its chapter, so its chapter_min must be that chapter's number.
    """
    chapter_id = topic.get("chapter")
    if chapter_id is None:
        return []
    if chapter_id not in chapters:
        return [f"unknown chapter '{chapter_id}'"]
    number = chapters[chapter_id].get("number")
    if topic.get("chapter_min") != number:
        return [f"chapter_min must be {number}, the number of chapter '{chapter_id}'"]
    return []


def check_ending(ending: dict) -> list[str]:
    """Return the problems of an ending's own fields."""
    problems = _check_title(ending)
    if ending.get("spoiler") != ENDING_SPOILER:
        problems.append(f"spoiler must be {ENDING_SPOILER}")
    problems.extend(check_bilingual_text(ending, "outcome"))
    return [*problems, *_check_requirements(ending)]


def _names_record(claim: dict, record: dict) -> bool:
    if not has_both_languages(claim.get("statement")) or not has_both_languages(record.get("title")):
        return False
    return any(record["title"][language] in claim["statement"][language] for language in LANGUAGES)


def _check_title(record: dict) -> list[str]:
    return check_bilingual_text(record, "title")


def _is_chapter_number(number: object) -> bool:
    return is_whole_number(number) and number >= FIRST_CHAPTER_NUMBER


def _check_mission_fields(mission: dict, chapters: dict[str, dict]) -> list[str]:
    problems = []
    if mission.get("chapter") not in chapters:
        problems.append(f"unknown chapter '{mission.get('chapter')}'")
    if mission.get("type") not in MISSION_TYPES:
        problems.append(f"type must be one of {MISSION_TYPES}")
    if mission.get("type") == STRANGER_TYPE and not mission.get("giver"):
        problems.append("a stranger mission needs giver")
    if "playable" in mission and mission["playable"] not in PLAYABLE_HEROES:
        problems.append(f"playable must be one of {PLAYABLE_HEROES}")
    return [*problems, *check_optional_flag(mission, "missable")]


def _check_closing(mission: dict, chapters: dict[str, dict], missions: dict[str, dict]) -> list[str]:
    closes_when = mission.get("closes_when")
    if closes_when is None:
        return []
    if mission.get("missable") is not True:
        return ["closes_when needs missable: true"]
    if closes_when in CLOSING_EVENTS:
        return []
    if closes_when not in missions:
        return [f"closes_when '{closes_when}' is not a mission, {END_OF_CHAPTER} or {TIMED_WINDOW}"]
    if _is_from_earlier_chapter(missions[closes_when], mission, chapters):
        return [f"closes_when '{closes_when}' comes from an earlier chapter"]
    return []


def _is_from_earlier_chapter(closing: dict, mission: dict, chapters: dict[str, dict]) -> bool:
    closing_number = chapters.get(closing.get("chapter"), {}).get("number")
    mission_number = chapters.get(mission.get("chapter"), {}).get("number")
    if not _is_chapter_number(closing_number) or not _is_chapter_number(mission_number):
        return False
    return closing_number < mission_number


def _check_prerequisites(mission: dict, missions: dict[str, dict]) -> list[str]:
    prerequisites = mission.get("prerequisites", [])
    if not isinstance(prerequisites, list):
        return ["prerequisites must be a list of mission ids"]
    return [f"unknown prerequisite '{mission_id}'" for mission_id in prerequisites if mission_id not in missions]


def _check_requirements(ending: dict) -> list[str]:
    requirements = ending.get("requirements")
    if not isinstance(requirements, list) or not requirements:
        return ["needs requirements"]
    ending_claims = ending.get("claims") or []
    problems = []
    for requirement in requirements:
        if not has_both_languages(requirement):
            problems.append("every requirement needs ru and en")
        claim_id = requirement.get("claim") if isinstance(requirement, dict) else None
        if claim_id not in ending_claims:
            problems.append(f"requirement claim '{claim_id}' is not in claims")
    return problems
