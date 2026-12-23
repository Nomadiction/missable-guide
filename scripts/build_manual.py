"""Build docs/manual/ from data/. Nothing reaches the manual except through this script.

Verified claims become facts, disputed claims are shown with every variant,
unverified and rejected claims stay out and are only counted in the coverage report.
"""

from __future__ import annotations

import sys
from pathlib import Path

import datamodel
import manual_guide_page
import manual_index_page
import manual_reference_pages
from exit_codes import EXIT_INVALID_DATA, EXIT_OK
from fact_dataset import INDEX_PAGE_NAME, ClaimStatus, Dataset, RecordVisibility
from manual_labels import COVERAGE_LABELS, COVERAGE_LANG, LABELS
from manual_markdown import format_source_links, render_patch_line
from record_fields import LANGUAGES, find_latest_patch, read_tip_spoiler

PROJECT_ROOT = Path(__file__).resolve().parent.parent
# Line ending of every built page: LF on any system, so two builds compare byte for byte.
PAGE_LINE_ENDING = "\n"
COVERAGE_FILE_NAME = "coverage.md"


def main(data_dir: Path = PROJECT_ROOT / "data", out_dir: Path = PROJECT_ROOT / "docs" / "manual") -> int:
    dataset = datamodel.load_dataset(data_dir)
    errors = datamodel.validate_dataset(dataset)
    if errors:
        datamodel.print_data_errors(errors, "Manual")
        return EXIT_INVALID_DATA
    _write_topic_pages(dataset, out_dir)
    _write_reference_pages(dataset, out_dir)
    _write_index_pages(dataset, out_dir)
    _write_coverage_report(dataset, out_dir)
    return EXIT_OK


def _write_topic_pages(dataset: Dataset, out_dir: Path) -> None:
    for lang in LANGUAGES:
        (out_dir / lang).mkdir(parents=True, exist_ok=True)
        for topic in dataset.topics.values():
            _write_page(out_dir / lang / f"{topic['id']}.md", render_topic(topic, dataset, lang), out_dir)


def _write_reference_pages(dataset: Dataset, out_dir: Path) -> None:
    for lang in LANGUAGES:
        (out_dir / lang).mkdir(parents=True, exist_ok=True)
        for name, text in manual_reference_pages.render_reference_pages(dataset, lang):
            _write_page(out_dir / lang / f"{name}.md", text, out_dir)


def _write_index_pages(dataset: Dataset, out_dir: Path) -> None:
    reference_page_names = manual_reference_pages.list_reference_page_names(dataset)
    for lang in LANGUAGES:
        index = manual_index_page.render_index(dataset, reference_page_names, lang)
        _write_page(out_dir / lang / f"{INDEX_PAGE_NAME}.md", index, out_dir)


def _write_page(page: Path, text: str, out_dir: Path) -> None:
    page.write_text(text, encoding="utf-8", newline=PAGE_LINE_ENDING)
    print(f"built {page.relative_to(out_dir.parent.parent)}")


def _write_coverage_report(dataset: Dataset, out_dir: Path) -> None:
    report = out_dir / COVERAGE_FILE_NAME
    report.write_text(render_coverage(dataset), encoding="utf-8", newline=PAGE_LINE_ENDING)
    print(f"built docs/manual/{COVERAGE_FILE_NAME}")


def render_topic(topic: dict, dataset: Dataset, lang: str) -> str:
    verified = _select_claims(dataset, topic["id"], ClaimStatus.VERIFIED)
    disputed = _select_claims(dataset, topic["id"], ClaimStatus.DISPUTED)
    header = _render_page_header(topic, _find_page_spoiler(topic, verified + disputed, dataset), lang)
    if not verified and not disputed:
        return "\n".join([*header, LABELS[lang]["nothing"], ""])
    lines = [
        *header,
        *render_patch_line(verified + disputed, dataset.patches, lang),
        *_render_tips_section(topic["id"], dataset, lang),
        *_render_facts_section(verified, dataset.sources, lang),
        *_render_disputed_section(disputed, dataset.sources, lang),
    ]
    return "\n".join(lines).rstrip() + "\n"


def _select_claims(dataset: Dataset, topic_id: str, status: ClaimStatus) -> list[dict]:
    return [claim for claim in dataset.claims.values() if claim["topic"] == topic_id and claim["status"] == status]


def _find_page_spoiler(topic: dict, claims: list[dict], dataset: Dataset) -> int:
    """The highest level on the page: a fact or tip may sit above its topic, and the manual shows them all at once."""
    tips = [tip for tip in dataset.tips.values() if tip["topic"] == topic["id"]]
    return max([topic["spoiler"], *(claim["spoiler"] for claim in claims), *(read_tip_spoiler(tip, topic) for tip in tips)])


def _render_page_header(topic: dict, spoiler: int, lang: str) -> list[str]:
    labels = LABELS[lang]
    lines = [f"# {topic['title'][lang]}", "", labels["generated"], ""]
    if spoiler > 0:
        lines += [labels["spoiler"].format(level=spoiler), ""]
    return lines


def _render_tips_section(topic_id: str, dataset: Dataset, lang: str) -> list[str]:
    labels = LABELS[lang]
    tips = [tip for tip in dataset.tips.values() if tip["topic"] == topic_id]
    visible_tips = datamodel.select_shown_tips(tips, dataset.claims)
    if not visible_tips:
        return []
    lines = [f"## {labels['tips']}", ""]
    for number, (tip, state) in enumerate(visible_tips, start=1):
        caveat = f" {labels['caveat']}" if state == RecordVisibility.CAVEAT else ""
        lines.append(f"{number}. {tip['advice'][lang]}{caveat}")
    return [*lines, ""]


def _render_facts_section(verified: list[dict], sources: dict[str, dict], lang: str) -> list[str]:
    if not verified:
        return []
    facts = [_render_fact(claim, sources, lang) for claim in verified]
    return [f"## {LABELS[lang]['facts']}", "", *facts, ""]


def _render_fact(claim: dict, sources: dict[str, dict], lang: str) -> str:
    labels = LABELS[lang]
    return (
        f"- {claim['statement'][lang]} "
        f"{labels['sources']}: {format_source_links(claim['sources'], sources)}. "
        f"{labels['confidence']}: {labels['levels'][claim['confidence']]}."
    )


def _render_disputed_section(disputed: list[dict], sources: dict[str, dict], lang: str) -> list[str]:
    if not disputed:
        return []
    labels = LABELS[lang]
    lines = [f"## {labels['disputed']}", "", labels["disputed_intro"], ""]
    for claim in disputed:
        lines += _render_disputed_claim(claim, sources, lang)
    return lines


def _render_disputed_claim(claim: dict, sources: dict[str, dict], lang: str) -> list[str]:
    labels = LABELS[lang]
    variants = [{"statement": claim["statement"], "sources": claim["sources"]}, *claim["variants"]]
    lines = []
    for number, variant in enumerate(variants, start=1):
        lines.append(
            f"- {labels['variant'].format(number=number)}: {variant['statement'][lang]} "
            f"{labels['sources']}: {format_source_links(variant['sources'], sources)}."
        )
    lines.append("")
    return lines


def render_coverage(dataset: Dataset) -> str:
    lines = [
        *_render_coverage_table(dataset),
        *_render_unverified_section(dataset),
        *_render_recheck_section(dataset),
        *_render_hidden_tips_section(dataset),
        *manual_reference_pages.render_reference_coverage(dataset),
        *manual_guide_page.render_guide_gaps_section(dataset),
    ]
    return "\n".join(lines) + "\n"


def _render_coverage_table(dataset: Dataset) -> list[str]:
    column_count = len(datamodel.STATUSES) + 1
    lines = [
        f"# {COVERAGE_LABELS['title']}",
        "",
        COVERAGE_LABELS["intro"],
        "",
        f"| {COVERAGE_LABELS['topic']} | {' | '.join(datamodel.STATUSES)} |",
        f"| {' | '.join(['---'] * column_count)} |",
    ]
    for topic in dataset.topics.values():
        statuses = [claim["status"] for claim in dataset.claims.values() if claim["topic"] == topic["id"]]
        row = " | ".join(str(statuses.count(status)) for status in datamodel.STATUSES)
        lines.append(f"| {topic['title'][COVERAGE_LANG]} | {row} |")
    counts = datamodel.count_claims_by_status(dataset)
    total = " | ".join(str(counts[status]) for status in datamodel.STATUSES)
    return [*lines, f"| {COVERAGE_LABELS['total']} | {total} |"]


def _render_unverified_section(dataset: Dataset) -> list[str]:
    unverified = [claim for claim in dataset.claims.values() if claim["status"] == ClaimStatus.UNVERIFIED]
    items = [f"- `{claim['id']}`: {claim['statement'][COVERAGE_LANG]}" for claim in unverified]
    return ["", f"## {COVERAGE_LABELS['unverified']}", "", *(items or [COVERAGE_LABELS["no_unverified"]])]


def _render_recheck_section(dataset: Dataset) -> list[str]:
    """Claims checked on a patch older than the latest one: rule 5 rechecks them after every patch."""
    if not dataset.patches:
        return []
    released = {patch_id: str(patch["released_at"]) for patch_id, patch in dataset.patches.items()}
    latest = find_latest_patch(list(dataset.patches.values()))["id"]
    stale = [
        claim
        for claim in dataset.claims.values()
        if released.get(claim["patch_checked"], "") < released[latest]
    ]
    items = [f"- `{claim['id']}` ({claim['patch_checked']}): {claim['statement'][COVERAGE_LANG]}" for claim in stale]
    title = COVERAGE_LABELS["recheck"].format(patch=latest)
    return ["", f"## {title}", "", *(items or [COVERAGE_LABELS["no_recheck"]])]


def _render_hidden_tips_section(dataset: Dataset) -> list[str]:
    tips = dataset.tips.values()
    hidden = [
        tip
        for tip in tips
        if datamodel.classify_visibility_by_claims(tip["based_on"], dataset.claims) == RecordVisibility.HIDDEN
    ]
    items = [f"- `{tip['id']}`: {tip['advice'][COVERAGE_LANG]}" for tip in hidden]
    return ["", f"## {COVERAGE_LABELS['hidden_tips']}", "", *(items or [COVERAGE_LABELS["no_hidden_tips"]])]


if __name__ == "__main__":
    sys.exit(main())
