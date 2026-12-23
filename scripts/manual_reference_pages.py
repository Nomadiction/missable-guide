"""Reference pages of the manual and their part of the coverage report.

Pages: controls, settings, cheats, missions, endings, places, points on the map, collections, vehicles, trophies
and guides.

A record is shown when every claim it rests on is published, the same rule as for tips.
A kind without any records gets no page, and chapters never get one: they head the missions page.
"""

from __future__ import annotations

from collections.abc import Callable
from typing import NamedTuple

import datamodel
import manual_collectible_page
import manual_guide_page
import manual_location_page
import manual_region_page
import manual_story_pages
import manual_trophy_page
import manual_vehicle_page
from collectible_reference import COLLECTIBLES_PAGE_NAME
from fact_dataset import Dataset, RecordVisibility, ShownRecord
from game_reference import (
    CHEATS_PAGE_NAME,
    CONTROL_CONTEXTS,
    CONTROL_SCHEMES,
    CONTROLS_PAGE_NAME,
    SETTINGS_PAGE_NAME,
    parse_press,
)
from guide_reference import GUIDES_PAGE_NAME, collect_guides_with_claims
from location_reference import LOCATIONS_PAGE_NAME
from manual_labels import COVERAGE_LABELS, COVERAGE_LANG, LABELS, REFERENCE_LABELS
from manual_markdown import render_patch_line
from manual_record_parts import (
    MENU_PATH_SEPARATOR,
    classify_record_visibility,
    collect_record_claims,
    mark_caveat,
    render_sources_line,
    render_table,
)
from region_reference import REGIONS_PAGE_NAME
from story_reference import ENDINGS_PAGE_NAME, MISSIONS_PAGE_NAME
from trophy_reference import TROPHIES_PAGE_NAME
from vehicle_reference import VEHICLES_PAGE_NAME

# Name of the chapter records in the coverage report, since they have no page of their own.
CHAPTERS_KIND_NAME = "chapters"
# Column order of the coverage table.
VISIBILITY_COLUMNS = (RecordVisibility.PUBLISHED, RecordVisibility.CAVEAT, RecordVisibility.HIDDEN)
# Joins the presses of a cheat in its table cell.
CHEAT_PRESS_SEPARATOR = " "
# Joins the captions of buttons pressed together, as in L3 + R3.
COMBINATION_CAPTION_SEPARATOR = " + "


class _ReferenceKind(NamedTuple):
    name: str
    records: dict[str, dict]
    # Renders the page body, None for a kind that is only counted and gets no page of its own.
    render_body: Callable[[list[ShownRecord], Dataset, str], list[str]] | None
    # Label key of the warning that opens the page, None for a page without one.
    warning_key: str | None


def render_reference_pages(dataset: Dataset, lang: str) -> list[tuple[str, str]]:
    """Return (page name, page text) for every reference kind that has records, in page order."""
    return [(kind.name, _render_reference_page(kind, dataset, lang)) for kind in _list_built_kinds(dataset)]


def list_reference_page_names(dataset: Dataset) -> list[str]:
    """Return the names of the reference pages the build writes, in page order."""
    return [kind.name for kind in _list_built_kinds(dataset)]


def _list_built_kinds(dataset: Dataset) -> list[_ReferenceKind]:
    return [kind for kind in _list_reference_kinds(dataset) if kind.records and kind.render_body]


def render_reference_coverage(dataset: Dataset) -> list[str]:
    """Return the coverage report sections that count reference records by visibility and list the hidden ones."""
    return [*_render_reference_coverage_table(dataset), *_render_hidden_records_section(dataset)]


def _render_reference_coverage_table(dataset: Dataset) -> list[str]:
    headers = [COVERAGE_LABELS[key] for key in ("reference_kind", "shown", "caveat", "hidden")]
    rows = []
    for kind in _list_reference_kinds(dataset):
        states = [classify_record_visibility(record, dataset) for record in kind.records.values()]
        counts = [str(states.count(state)) for state in VISIBILITY_COLUMNS]
        rows.append([REFERENCE_LABELS[COVERAGE_LANG][f"{kind.name}_title"], *counts])
    return ["", f"## {COVERAGE_LABELS['reference']}", "", *render_table(headers, rows)]


def _render_hidden_records_section(dataset: Dataset) -> list[str]:
    items = [
        f"- `{record_id}` ({kind.name})"
        for kind in _list_reference_kinds(dataset)
        for record_id, record in kind.records.items()
        if classify_record_visibility(record, dataset) == RecordVisibility.HIDDEN
    ]
    return [f"## {COVERAGE_LABELS['hidden_records']}", "", *(items or [COVERAGE_LABELS["no_hidden_records"]])]


def _list_reference_kinds(dataset: Dataset) -> tuple[_ReferenceKind, ...]:
    return (
        _ReferenceKind(CONTROLS_PAGE_NAME, dataset.controls, _render_controls_body, warning_key=None),
        _ReferenceKind(SETTINGS_PAGE_NAME, dataset.settings, _render_settings_body, warning_key=None),
        _ReferenceKind(CHEATS_PAGE_NAME, dataset.cheats, _render_cheats_body, warning_key="cheats_warning"),
        _ReferenceKind(CHAPTERS_KIND_NAME, dataset.chapters, None, warning_key=None),
        _ReferenceKind(MISSIONS_PAGE_NAME, dataset.missions, manual_story_pages.render_missions_body, warning_key=None),
        _ReferenceKind(
            ENDINGS_PAGE_NAME, dataset.endings, manual_story_pages.render_endings_body, warning_key="endings_warning"
        ),
        _ReferenceKind(REGIONS_PAGE_NAME, dataset.regions, manual_region_page.render_regions_body, warning_key=None),
        _ReferenceKind(
            LOCATIONS_PAGE_NAME, dataset.locations, manual_location_page.render_locations_body, warning_key=None
        ),
        _ReferenceKind(
            COLLECTIBLES_PAGE_NAME,
            dataset.collectibles,
            manual_collectible_page.render_collectibles_body,
            warning_key=None,
        ),
        _ReferenceKind(VEHICLES_PAGE_NAME, dataset.vehicles, manual_vehicle_page.render_vehicles_body, warning_key=None),
        _ReferenceKind(TROPHIES_PAGE_NAME, dataset.trophies, manual_trophy_page.render_trophies_body, warning_key=None),
        _ReferenceKind(
            GUIDES_PAGE_NAME,
            collect_guides_with_claims(dataset.guides),
            manual_guide_page.render_guides_body,
            warning_key=None,
        ),
    )


def _render_reference_page(kind: _ReferenceKind, dataset: Dataset, lang: str) -> str:
    shown = datamodel.select_shown_reference_records(kind.records.values(), dataset.claims)
    header = _render_reference_header(kind, shown, lang)
    if not shown:
        return "\n".join([*header, REFERENCE_LABELS[lang]["nothing"], ""])
    shown_claims = collect_record_claims([record for record, _ in shown], dataset)
    lines = [
        *header,
        *render_patch_line(shown_claims, dataset.patches, lang),
        *kind.render_body(shown, dataset, lang),
        *_render_caveat_note(shown, lang),
    ]
    return "\n".join(lines).rstrip() + "\n"


def _render_reference_header(kind: _ReferenceKind, shown: list[ShownRecord], lang: str) -> list[str]:
    labels = REFERENCE_LABELS[lang]
    lines = [f"# {labels[f'{kind.name}_title']}", ""]
    if kind.warning_key:
        lines += [labels[kind.warning_key], ""]
    lines += [LABELS[lang]["generated"], ""]
    spoiler = max((record["spoiler"] for record, _ in shown), default=0)
    if spoiler > 0:
        lines += [LABELS[lang]["spoiler"].format(level=spoiler), ""]
    return lines


def _render_caveat_note(shown: list[ShownRecord], lang: str) -> list[str]:
    if all(state != RecordVisibility.CAVEAT for _, state in shown):
        return []
    return [REFERENCE_LABELS[lang]["caveat_note"], ""]


def _render_controls_body(shown: list[ShownRecord], dataset: Dataset, lang: str) -> list[str]:
    lines = []
    for scheme in CONTROL_SCHEMES:
        scheme_rows = [(record, state) for record, state in shown if record["scheme"] == scheme]
        if scheme_rows:
            lines += _render_scheme_section(scheme, scheme_rows, dataset, lang)
    return lines


def _render_scheme_section(scheme: str, rows: list[ShownRecord], dataset: Dataset, lang: str) -> list[str]:
    labels = REFERENCE_LABELS[lang]
    lines = [f"## {labels['schemes'][scheme]}", ""]
    for context in CONTROL_CONTEXTS:
        context_rows = [(record, state) for record, state in rows if record["context"] == context]
        if not context_rows:
            continue
        cells = [_build_control_cells(record, state, lang) for record, state in context_rows]
        lines += [
            f"### {labels['contexts'][context]}",
            "",
            *render_table([labels["action"], labels["buttons"]], cells),
            *render_sources_line(context_rows, dataset, lang),
        ]
    return lines


def _build_control_cells(binding: dict, state: RecordVisibility, lang: str) -> list[str]:
    return [mark_caveat(binding["action"][lang], state, lang), _format_press(binding["input"], lang)]


def _format_press(press: str, lang: str) -> str:
    labels = REFERENCE_LABELS[lang]
    mode, buttons = parse_press(press)
    captions = COMBINATION_CAPTION_SEPARATOR.join(labels["button_captions"][button] for button in buttons)
    return labels["press_modes"][mode].format(buttons=captions)


def _render_settings_body(shown: list[ShownRecord], dataset: Dataset, lang: str) -> list[str]:
    labels = REFERENCE_LABELS[lang]
    headers = [labels["menu_item"], labels["default"], labels["recommended"], labels["audience"], labels["reason"]]
    cells = [_build_setting_cells(record, state, lang) for record, state in shown]
    return [*render_table(headers, cells), *render_sources_line(shown, dataset, lang)]


def _build_setting_cells(setting: dict, state: RecordVisibility, lang: str) -> list[str]:
    labels = REFERENCE_LABELS[lang]
    has_recommendation = "recommended" in setting
    recommended = _format_setting_value(setting["recommended"], lang) if has_recommendation else labels["keep_default"]
    reason = setting["reason"][lang] if has_recommendation else ""
    return [
        mark_caveat(MENU_PATH_SEPARATOR.join(setting["path"]), state, lang),
        _format_setting_value(setting["default"], lang),
        recommended,
        labels["audiences"][setting["audience"]],
        reason,
    ]


def _format_setting_value(value: object, lang: str) -> str:
    if isinstance(value, bool):
        return REFERENCE_LABELS[lang]["on" if value else "off"]
    return str(value)


def _render_cheats_body(shown: list[ShownRecord], dataset: Dataset, lang: str) -> list[str]:
    labels = REFERENCE_LABELS[lang]
    headers = [labels["code"], labels["cheat_name"], labels["effect"], labels["unlock"], labels["trophies"], labels["saves"]]
    cells = [_build_cheat_cells(record, state, lang) for record, state in shown]
    return [*render_table(headers, cells), *render_sources_line(shown, dataset, lang)]


def _build_cheat_cells(cheat: dict, state: RecordVisibility, lang: str) -> list[str]:
    labels = REFERENCE_LABELS[lang]
    return [
        mark_caveat(CHEAT_PRESS_SEPARATOR.join(_format_press(press, lang) for press in cheat["input"]), state, lang),
        cheat["name"],
        cheat["effect"][lang],
        cheat["unlock_condition"][lang],
        labels["yes" if cheat["disables_trophies"] else "no"],
        labels["yes" if cheat["disables_saves"] else "no"],
    ]
