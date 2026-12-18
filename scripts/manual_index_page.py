"""The contents page of the manual: topic pages by the groups of the app's reference screen, then the reference pages."""

from __future__ import annotations

from fact_dataset import Dataset, TopicGroup
from manual_labels import LABELS, REFERENCE_LABELS


def render_index(dataset: Dataset, reference_page_names: list[str], lang: str) -> str:
    """Return the contents page: a section per group that has topics, then the built reference pages."""
    labels = LABELS[lang]
    lines = [f"# {labels['index_title']}", "", labels["generated"], "", labels["index_intro"], ""]
    for group in TopicGroup:
        topics = [topic for topic in dataset.topics.values() if topic["group"] == group]
        if topics:
            lines += [f"## {labels['groups'][group]}", ""]
            lines += [f"- [{topic['title'][lang]}]({topic['id']}.md)" for topic in topics]
            lines.append("")
    lines += [f"## {labels['reference_pages']}", ""]
    lines += [f"- [{REFERENCE_LABELS[lang][f'{name}_title']}]({name}.md)" for name in reference_page_names]
    return "\n".join([*lines, ""])
