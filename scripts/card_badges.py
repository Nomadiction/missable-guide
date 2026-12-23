"""Badges of a fact card: the chapter a fact applies from and whether it can be missed.

Both come from the shown missions and collectibles that cite the fact, and a fact may also be marked missable itself.
"""

from __future__ import annotations

from typing import NamedTuple

from record_fields import read_fact_chapter


class CardBadges(NamedTuple):
    """What a card shows next to a fact: "from chapter N" and "missable"."""

    from_chapter: int
    missable: bool


class LinkedRecord(NamedTuple):
    """A mission or collectible citing a fact. chapter_number is None when it names no shown chapter."""

    chapter_number: int | None
    missable: bool


def collect_card_badges(
    claims: dict[str, dict],
    topics: dict[str, dict],
    linked_records: dict[str, list[LinkedRecord]],
) -> dict[str, CardBadges]:
    """Return the badges of every given claim, keyed by claim id.

    A claim cited by no record with a chapter applies from its own chapter_min, or its topic's when it has none.
    """
    return {
        claim_id: _build_badges(
            linked_records.get(claim_id, []),
            read_fact_chapter(claim, topics[claim["topic"]]),
            is_fact_missable(claim, linked_records.get(claim_id, [])),
        )
        for claim_id, claim in claims.items()
    }


def link_records_to_claims(
    missions: list[dict], collectibles: list[dict], chapters: dict[str, dict]
) -> dict[str, list[LinkedRecord]]:
    """Return, per claim id, the missions and collectibles that cite it, with the number of their chapter."""
    linked: dict[str, list[LinkedRecord]] = {}
    for record, chapter_id in _pair_records_with_chapters(missions, collectibles):
        chapter_number = chapters.get(chapter_id, {}).get("number")
        for claim_id in record["claims"]:
            linked.setdefault(claim_id, []).append(LinkedRecord(chapter_number, record.get("missable") is True))
    return linked


def _pair_records_with_chapters(missions: list[dict], collectibles: list[dict]) -> list[tuple[dict, str | None]]:
    """A mission belongs to its chapter, a collectible to the chapter it becomes available from, if it names one."""
    return [
        *((mission, mission["chapter"]) for mission in missions),
        *((collectible, collectible.get("available_from")) for collectible in collectibles),
    ]


def is_fact_missable(claim: dict, records: list[LinkedRecord]) -> bool:
    """A fact can be missed when it is marked so itself or a missable mission or collectible cites it."""
    return claim.get("missable") is True or any(record.missable for record in records)


def _build_badges(records: list[LinkedRecord], fact_chapter: int, missable: bool) -> CardBadges:
    chapter_numbers = [record.chapter_number for record in records if record.chapter_number is not None]
    from_chapter = min(chapter_numbers) if chapter_numbers else fact_chapter
    return CardBadges(from_chapter, missable)
