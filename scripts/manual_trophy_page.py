"""Body of the trophies page: one table with the grade, the hidden flag and the missions of each trophy.

Missions come only when their own claims are published, the same rule as the missions page.
"""

from __future__ import annotations

from fact_dataset import Dataset, RecordVisibility, ShownRecord
from manual_labels import REFERENCE_LABELS
from manual_record_parts import list_shown_mission_titles, mark_caveat, render_sources_line, render_table

# Label keys of the table's columns.
COLUMN_KEYS = ("trophy", "grade", "hidden", "trophy_missions")
# Joins the missions of a trophy that several missions lead to.
MISSION_SEPARATOR = ", "


def render_trophies_body(shown: list[ShownRecord], dataset: Dataset, lang: str) -> list[str]:
    headers = [REFERENCE_LABELS[lang][key] for key in COLUMN_KEYS]
    cells = [_build_trophy_cells(record, state, dataset, lang) for record, state in shown]
    return [*render_table(headers, cells), *render_sources_line(shown, dataset, lang)]


def _build_trophy_cells(trophy: dict, state: RecordVisibility, dataset: Dataset, lang: str) -> list[str]:
    labels = REFERENCE_LABELS[lang]
    return [
        mark_caveat(trophy["title"][lang], state, lang),
        labels["grades"][trophy["grade"]],
        _format_hidden(trophy, lang),
        _list_shown_missions(trophy, dataset, lang),
    ]


def _format_hidden(trophy: dict, lang: str) -> str:
    """Leave the cell empty when no verified fact says whether the trophy is hidden."""
    if "hidden" not in trophy:
        return ""
    return REFERENCE_LABELS[lang]["hidden_yes" if trophy["hidden"] else "hidden_no"]


def _list_shown_missions(trophy: dict, dataset: Dataset, lang: str) -> str:
    return MISSION_SEPARATOR.join(list_shown_mission_titles(trophy.get("missions", []), dataset, lang))
