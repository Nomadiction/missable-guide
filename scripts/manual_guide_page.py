"""Body of the guides page, a section per topic with its cards, and the coverage report's list of their gaps.

Mission and point titles come only when their own claims are published, the same rule as on the other pages.
"""

from __future__ import annotations

from fact_dataset import Dataset, RecordVisibility, ShownRecord
from guide_reference import EXPECTED_LINES, LineLink, list_named_links
from manual_labels import COVERAGE_LABELS, COVERAGE_LANG, REFERENCE_LABELS
from manual_record_parts import is_record_shown, mark_caveat, render_sources_line

# Lines that say what the job is worth, read before its steps.
LINES_ABOVE_STEPS = ("reward", "why")
# Lines that answer where, until when and what if, read after the steps.
LINES_BELOW_STEPS = ("where", "when", "if_missed", "tip")


def render_guides_body(shown: list[ShownRecord], dataset: Dataset, lang: str) -> list[str]:
    """Return a section per topic that has shown guides, in the order of the topics."""
    lines = []
    for topic in dataset.topics.values():
        topic_rows = [(guide, state) for guide, state in shown if guide["topic"] == topic["id"]]
        if topic_rows:
            lines += [f"## {topic['title'][lang]}", ""]
            lines += [line for guide, state in topic_rows for line in _render_guide(guide, state, dataset, lang)]
    return lines


def render_guide_gaps_section(dataset: Dataset) -> list[str]:
    """Return the coverage report section that names the guides without a place, a deadline or a consequence."""
    items = [
        f"- `{guide_id}`: {_list_missing_lines(guide)}"
        for guide_id, guide in dataset.guides.items()
        if any(name not in guide for name in EXPECTED_LINES)
    ]
    return ["", f"## {COVERAGE_LABELS['guide_gaps']}", "", *(items or [COVERAGE_LABELS["no_guide_gaps"]])]


def _list_missing_lines(guide: dict) -> str:
    labels = REFERENCE_LABELS[COVERAGE_LANG]["guide_lines"]
    return ", ".join(labels[name].lower() for name in EXPECTED_LINES if name not in guide)


def _render_guide(guide: dict, state: RecordVisibility, dataset: Dataset, lang: str) -> list[str]:
    steps = [f"{position}. {step[lang]}" for position, step in enumerate(guide["steps"], start=1)]
    return [
        f"### {mark_caveat(guide['title'][lang], state, lang)}",
        "",
        *_render_lines(guide, LINES_ABOVE_STEPS, dataset, lang),
        *steps,
        "",
        *_render_lines(guide, LINES_BELOW_STEPS, dataset, lang),
        *render_sources_line([(guide, state)], dataset, lang),
    ]


def _render_lines(guide: dict, names: tuple[str, ...], dataset: Dataset, lang: str) -> list[str]:
    labels = REFERENCE_LABELS[lang]["guide_lines"]
    lines = [
        f"- {labels[name]}: {guide[name][lang]}{_name_linked_records(name, guide[name], dataset, lang)}"
        for name in names
        if name in guide
    ]
    return [*lines, ""] if lines else []


def _name_linked_records(name: str, line: dict, dataset: Dataset, lang: str) -> str:
    return "".join(_name_linked_record(link, line, dataset, lang) for link in list_named_links(name, line))


def _name_linked_record(link: LineLink, line: dict, dataset: Dataset, lang: str) -> str:
    """A sentence naming the line's point or mission, nothing when the record is hidden."""
    record = getattr(dataset, link.dataset_field)[line[link.key]]
    if not is_record_shown(record, dataset):
        return ""
    return f" {REFERENCE_LABELS[lang]['guide_links'][link.key].format(title=record['title'][lang])}"
