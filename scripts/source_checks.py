"""Checks of how sources are kept: one id per page, and no source that no claim cites.

These change with the bookkeeping of sources, not with the rules that decide a claim's status.
"""

from __future__ import annotations

# Ending of a URL that leads to the same page with or without it.
TRAILING_SLASH = "/"


def check_source_urls(sources: dict[str, dict]) -> list[str]:
    """Return a line per source whose page an earlier source already holds."""
    owners: dict[str, str] = {}
    errors = []
    for source_id, source in sources.items():
        url = source.get("url")
        if not isinstance(url, str):
            # The source check reports a missing or malformed url, so only text addresses are compared here.
            continue
        page = _normalize_url(url)
        if page in owners:
            errors.append(f"source {source_id}: url is taken by source {owners[page]}")
        else:
            owners[page] = source_id
    return errors


def _normalize_url(url: str) -> str:
    return url.rstrip(TRAILING_SLASH)


def find_unused_sources(sources: dict[str, dict], claims: dict[str, dict]) -> list[str]:
    """Return the ids of sources that neither a claim nor one of its variants cites, in source order."""
    cited = {ref.get("source") for claim in claims.values() for ref in list_claim_source_refs(claim)}
    return [source_id for source_id in sources if source_id not in cited]


def list_claim_source_refs(claim: dict) -> list[dict]:
    """Return the source references of a claim and of every variant, in that order."""
    variant_refs = [ref for variant in claim.get("variants") or [] for ref in variant.get("sources") or []]
    return [*(claim.get("sources") or []), *variant_refs]
