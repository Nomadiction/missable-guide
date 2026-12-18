"""Markdown pieces every manual page shares: the patch line and the source links."""

from __future__ import annotations

from manual_labels import LABELS
from record_fields import read_patch_name


def render_patch_line(shown_claims: list[dict], patches: dict[str, dict], lang: str) -> list[str]:
    """Name every patch the shown claims were checked on and the latest check date."""
    patch_names = sorted({read_patch_name(patches[claim["patch_checked"]]) for claim in shown_claims})
    latest_check = max(str(claim["checked_at"]) for claim in shown_claims)
    return [LABELS[lang]["patch"].format(patches=", ".join(patch_names), date=latest_check), ""]


def format_source_links(refs: list[dict], sources: dict[str, dict]) -> str:
    """Turn claim source references into markdown links, in the order given."""
    return ", ".join(f"[{sources[ref['source']]['name']}]({sources[ref['source']]['url']})" for ref in refs)
