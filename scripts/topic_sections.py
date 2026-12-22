"""Rules of the optional sections a long topic is split into, the headings and chips of its screen."""

from __future__ import annotations

import re
from collections import Counter

from fact_dataset import PUBLISHABLE
from record_fields import check_bilingual_text

# A section id stands in the address of the topic screen, so it takes only what an address keeps as written.
SECTION_ID_PATTERN = re.compile(r"[a-z0-9]+(-[a-z0-9]+)*")


def check_topic_sections(topic: dict) -> list[str]:
    """Return the problems of a topic's sections, none when the topic has no sections at all.

    Every publishable claim must stand in exactly one section: the screen draws a split topic section by section, so a
    claim outside them would vanish from it without a trace.
    """
    if "sections" not in topic:
        return []
    sections = topic["sections"]
    if not isinstance(sections, list) or not sections or not all(isinstance(section, dict) for section in sections):
        return ["sections must be a non-empty list of records"]
    return [
        *(f"section {section.get('id')}: {problem}" for section in sections for problem in _check_section(section)),
        *_check_repeated_ids(sections),
        *_check_claim_coverage(sections, topic.get("claims") or []),
    ]


def _check_section(section: dict) -> list[str]:
    problems = check_bilingual_text(section, "title")
    section_id = section.get("id")
    # YAML reads a bare number as a number, which would never equal the text of the address.
    if not isinstance(section_id, str) or not SECTION_ID_PATTERN.fullmatch(section_id):
        problems.append("id must be lowercase words joined by hyphens")
    if not _read_claim_ids(section):
        problems.append("needs a list of claims")
    return problems


def _read_claim_ids(section: dict) -> list:
    """The section's claims, none when the field is missing or is not a list, which _check_section reports."""
    claim_ids = section.get("claims")
    return claim_ids if isinstance(claim_ids, list) else []


def _check_repeated_ids(sections: list[dict]) -> list[str]:
    counts = Counter(section.get("id") for section in sections)
    return [f"section id '{section_id}' is used {count} times" for section_id, count in counts.items() if count > 1]


def _check_claim_coverage(sections: list[dict], claims: list[dict]) -> list[str]:
    counts = Counter(claim_id for section in sections for claim_id in _read_claim_ids(section))
    known_ids = {claim.get("id") for claim in claims}
    publishable_ids = [claim.get("id") for claim in claims if claim.get("status") in PUBLISHABLE]
    return [
        *(f"sections name unknown claim '{claim_id}'" for claim_id in counts if claim_id not in known_ids),
        *(f"claim '{claim_id}' is in {count} sections" for claim_id, count in counts.items() if count > 1),
        *(f"claim '{claim_id}' is in no section" for claim_id in publishable_ids if claim_id not in counts),
    ]
