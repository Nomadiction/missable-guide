"""Bodies of the story pages: missions grouped by chapter and the endings with what each one takes.

The header, the patch line and the caveat note around a body come from manual_reference_pages,
the same as for every other reference page.
"""

from __future__ import annotations

from fact_dataset import Dataset, RecordVisibility, ShownRecord
from manual_labels import REFERENCE_LABELS
from manual_record_parts import (
    classify_record_visibility,
    list_shown_mission_titles,
    mark_caveat,
    render_sources_line,
    render_table,
)
from story_reference import CLOSING_EVENTS

# Joins the titles of the missions that open a mission in its table cell.
PREREQUISITE_SEPARATOR = ", "


def render_missions_body(shown: list[ShownRecord], dataset: Dataset, lang: str) -> list[str]:
    """Return a section per chapter, in chapter number order, with a table of its shown missions."""
    lines = []
    for chapter in sorted(dataset.chapters.values(), key=lambda chapter: chapter["number"]):
        chapter_rows = [(mission, state) for mission, state in shown if mission["chapter"] == chapter["id"]]
        if chapter_rows:
            lines += _render_chapter_section(chapter, chapter_rows, dataset, lang)
    return lines


def _render_chapter_section(chapter: dict, rows: list[ShownRecord], dataset: Dataset, lang: str) -> list[str]:
    labels = REFERENCE_LABELS[lang]
    chapter_state = classify_record_visibility(chapter, dataset)
    if chapter_state == RecordVisibility.HIDDEN:
        heading_lines = [f"## {labels['chapter_number'].format(number=chapter['number'])}", ""]
        source_rows = rows
    else:
        heading_lines = _render_chapter_heading(chapter, chapter_state, dataset, lang)
        source_rows = [(chapter, chapter_state), *rows]
    headers = [labels[key] for key in ("mission", "mission_type", "hero", "opens_after", "closes")]
    cells = [_build_mission_cells(mission, state, dataset, lang) for mission, state in rows]
    return [*heading_lines, *render_table(headers, cells), *render_sources_line(source_rows, dataset, lang)]


def _render_chapter_heading(chapter: dict, state: RecordVisibility, dataset: Dataset, lang: str) -> list[str]:
    lines = [f"## {mark_caveat(chapter['title'][lang], state, lang)}", ""]
    point_mission_id = chapter.get("point_of_no_return")
    if point_mission_id:
        mission_title = _name_mission(point_mission_id, dataset, lang)
        lines += [REFERENCE_LABELS[lang]["point_of_no_return"].format(mission=mission_title), ""]
    return lines


def _build_mission_cells(mission: dict, state: RecordVisibility, dataset: Dataset, lang: str) -> list[str]:
    labels = REFERENCE_LABELS[lang]
    hero = labels["heroes"][mission["playable"]] if "playable" in mission else labels["hero_unknown"]
    prerequisite_titles = [_name_mission(mission_id, dataset, lang) for mission_id in mission.get("prerequisites", [])]
    return [
        mark_caveat(mission["title"][lang], state, lang),
        labels["mission_types"][mission["type"]],
        hero,
        PREREQUISITE_SEPARATOR.join(prerequisite_titles),
        _describe_closing(mission, dataset, lang),
    ]


def _name_mission(mission_id: str, dataset: Dataset, lang: str) -> str:
    """A hidden mission is named only as unconfirmed, so the reader still learns that a mission stands there."""
    shown_titles = list_shown_mission_titles([mission_id], dataset, lang)
    return shown_titles[0] if shown_titles else REFERENCE_LABELS[lang]["mission_unconfirmed"]


def _describe_closing(mission: dict, dataset: Dataset, lang: str) -> str:
    labels = REFERENCE_LABELS[lang]
    closes_when = mission.get("closes_when")
    if "missable" not in mission:
        return labels["missable_unknown"]
    if not mission["missable"]:
        return labels["not_missable"]
    if closes_when is None:
        return labels["closes_unknown"]
    if closes_when in CLOSING_EVENTS:
        return labels["closing_events"][closes_when]
    closing_titles = list_shown_mission_titles([closes_when], dataset, lang)
    if not closing_titles:
        return labels["closes_unknown"]
    return labels["closes_with"].format(mission=closing_titles[0])


def render_endings_body(shown: list[ShownRecord], dataset: Dataset, lang: str) -> list[str]:
    """Return a section per shown ending: its outcome, the requirements and the sources."""
    return [line for ending, state in shown for line in _render_ending(ending, state, dataset, lang)]


def _render_ending(ending: dict, state: RecordVisibility, dataset: Dataset, lang: str) -> list[str]:
    requirements = [f"- {requirement[lang]}" for requirement in ending["requirements"]]
    return [
        f"## {mark_caveat(ending['title'][lang], state, lang)}",
        "",
        ending["outcome"][lang],
        "",
        f"{REFERENCE_LABELS[lang]['requirements']}:",
        "",
        *requirements,
        "",
        *render_sources_line([(ending, state)], dataset, lang),
    ]
