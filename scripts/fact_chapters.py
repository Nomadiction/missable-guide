"""The chapter a fact, a tip or a guide opens at, and the check that its text names nothing of a later chapter.

A fact opens at its topic's chapter unless it carries its own, later chapter_min: a fact of a chapter 1 topic that
names a chapter 4 mission must wait for chapter 4, or its text would give away what the mission's own screen hides.
"""

from __future__ import annotations

import re
from collections.abc import Iterator
from typing import NamedTuple

from fact_dataset import PUBLISHABLE, Dataset
from guide_reference import list_guide_lines
from record_fields import LANGUAGES, MAX_OPEN_SPOILER, is_whole_number, read_fact_chapter

# Levels shown in every spoiler mode ignore the chapter, so a chapter of its own hides only the levels above them.
MIN_GATED_SPOILER = MAX_OPEN_SPOILER + 1


class NamedKind(NamedTuple):
    # The word an error line names a record of the kind by.
    singular: str
    # Per language, a regex alternation of the words a text names the kind by ("миссии", "trophy").
    words: dict[str, str]


# Record kinds whose names the app hides until their chapter.
NAMED_KINDS = {
    "missions": NamedKind("mission", {"ru": r"мисси\w*", "en": r"missions?"}),
    "vehicles": NamedKind("vehicle", {"ru": r"машин\w*", "en": r"vehicles?|cars?"}),
    "trophies": NamedKind("trophy", {"ru": r"трофе\w*", "en": r"troph(?:y|ies)"}),
    "locations": NamedKind("location", {"ru": r"точк\w*|мест\w*", "en": r"locations?|places?|spots?"}),
    "regions": NamedKind("region", {"ru": r"район\w*|округ\w*", "en": r"districts?|count(?:y|ies)"}),
    "collectibles": NamedKind("collectible", {"ru": r"коллекци\w*|предмет\w*", "en": r"collectibles?"}),
}
# Record flag for a title that is also a name or plain word ("Trust"): it counts only next to its kind's word.
COMMON_TITLE_FLAG = "title_is_common"
# Allowed between a common title and its kind's word: spaces and quotes, since line breaks join a fact's versions.
KIND_WORD_GAP = r"""[ \t"']+"""
# Punctuation around a title ("Spin On This!") that a text retelling it drops.
TITLE_EDGE_PUNCTUATION = "!?.,:;'\" "


class NamedRecord(NamedTuple):
    kind: str
    record_id: str
    # One pattern per language: the title in any case, as a whole phrase, or next to its kind's word.
    patterns: dict[str, re.Pattern[str]]
    chapter: int


def check_fact_chapter(record: dict, topic: dict, spoiler: object) -> list[str]:
    """Return the problems of an optional chapter_min on a fact, a tip or a guide: a whole number, never before
    its topic's, and above it only with a spoiler level the chapter rule applies to."""
    if "chapter_min" not in record:
        return []
    chapter = record["chapter_min"]
    topic_chapter = topic.get("chapter_min")
    if not is_whole_number(chapter) or not is_whole_number(topic_chapter):
        return ["chapter_min must be a whole number"]
    if chapter < topic_chapter:
        return [f"chapter_min {chapter} is before chapter {topic_chapter} of its topic"]
    if chapter > topic_chapter and not (is_whole_number(spoiler) and spoiler >= MIN_GATED_SPOILER):
        return [f"chapter_min above its topic's needs spoiler {MIN_GATED_SPOILER} or more"]
    return []


def check_chapter_covers_claims(record: dict, topic: dict, claim_ids: list[str], dataset: Dataset) -> list[str]:
    """A tip or a guide retells its claims, so it opens no earlier than the latest of them."""
    record_chapter = read_fact_chapter(record, topic)
    if not is_whole_number(record_chapter):
        return []
    claim_chapters = [
        read_fact_chapter(dataset.claims[claim_id], dataset.topics[dataset.claims[claim_id]["topic"]])
        for claim_id in claim_ids
        if claim_id in dataset.claims
    ]
    latest = max((chapter for chapter in claim_chapters if is_whole_number(chapter)), default=record_chapter)
    if record_chapter < latest:
        return [f"chapter {record_chapter} is before chapter {latest} of its claims"]
    return []


def find_names_of_later_records(dataset: Dataset) -> list[str]:
    """Return a line per shown fact, tip or guide whose text names a record the app still hides at its chapter."""
    named = list(_list_hidden_names(dataset))
    shown_claims = (
        (f"claim {claim_id}", claim, _list_claim_texts(claim))
        for claim_id, claim in dataset.claims.items()
        if claim.get("status") in PUBLISHABLE
    )
    tips = ((f"tip {tip_id}", tip, _list_tip_texts(tip)) for tip_id, tip in dataset.tips.items())
    guides = ((f"guide {guide_id}", guide, _list_guide_texts(guide)) for guide_id, guide in dataset.guides.items())
    problems = []
    for label, record, texts in (*shown_claims, *tips, *guides):
        if record.get("topic") not in dataset.topics:
            continue
        chapter = read_fact_chapter(record, dataset.topics[record["topic"]])
        if not is_whole_number(chapter):
            continue
        problems.extend(
            f"{label}: names {NAMED_KINDS[hidden.kind].singular} {hidden.record_id} of chapter {hidden.chapter}, "
            f"so it needs chapter_min {hidden.chapter}"
            for hidden in named
            if hidden.chapter > chapter and any(hidden.patterns[lang].search(texts[lang]) for lang in LANGUAGES)
        )
    return problems


def _list_hidden_names(dataset: Dataset) -> Iterator[NamedRecord]:
    for kind, named_kind in NAMED_KINDS.items():
        for record_id, record in getattr(dataset, kind).items():
            spoiler, chapter, titles = record.get("spoiler"), record.get("chapter_min"), record.get("title") or {}
            if not (is_whole_number(spoiler) and spoiler >= MIN_GATED_SPOILER):
                continue
            if is_whole_number(chapter) and all(titles.get(lang) for lang in LANGUAGES):
                yield NamedRecord(kind, record_id, _compile_names(record, named_kind), chapter)


def _compile_names(record: dict, named_kind: NamedKind) -> dict[str, re.Pattern[str]]:
    """A text names a record however it cases the title, but only as whole words: "Trust" is not inside
    "Trustworthy". A common title names it only next to its kind's word, before it or after it."""
    patterns = {}
    for lang in LANGUAGES:
        name = re.escape(record["title"][lang].strip(TITLE_EDGE_PUNCTUATION))
        if record.get(COMMON_TITLE_FLAG):
            words = f"(?:{named_kind.words[lang]})"
            name = f"{words}{KIND_WORD_GAP}{name}|{name}{KIND_WORD_GAP}{words}"
        patterns[lang] = re.compile(rf"(?<!\w)(?:{name})(?!\w)", re.IGNORECASE)
    return patterns


def _list_tip_texts(tip: dict) -> dict[str, str]:
    advice = tip.get("advice") or {}
    return {lang: advice.get(lang, "") for lang in LANGUAGES}


def _list_guide_texts(guide: dict) -> dict[str, str]:
    """The title and every line of the card, since any of them may name a later record."""
    title = guide.get("title")
    # A title that is plain text is reported by check_guide, so here it is only passed over.
    texts = [*([title] if isinstance(title, dict) else []), *list_guide_lines(guide)]
    return {lang: "\n".join(str(text.get(lang, "")) for text in texts) for lang in LANGUAGES}


def _list_claim_texts(claim: dict) -> dict[str, str]:
    """Every version a card shows, joined per language: a disputed fact names what its variants name too."""
    variants = claim.get("variants") or []
    statements = [claim.get("statement") or {}, *(variant.get("statement") or {} for variant in variants)]
    return {lang: "\n".join(statement.get(lang, "") for statement in statements) for lang in LANGUAGES}
