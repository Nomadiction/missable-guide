"""Texts that name a trophy the game hides until it is earned.

The app keeps such a name behind a tap. A fact may have to name the trophy it is about, so it is closed whole, while a
tip and a guide stand open on many screens and must do without the name.
"""

from __future__ import annotations

import re

import fact_chapters
from fact_dataset import Dataset
from record_fields import LANGUAGES, has_both_languages

TROPHY_WORDS = fact_chapters.NAMED_KINDS["trophies"]


class HiddenTrophyNames:
    """The names of the hidden trophies, compiled once to look for them in many texts."""

    def __init__(self, dataset: Dataset) -> None:
        # Records checked for their own fields elsewhere may still lack a title here, so those are passed over.
        chapter_titles = [_read_title(chapter).casefold() for chapter in dataset.chapters.values()]
        hidden = {
            trophy_id: trophy
            for trophy_id, trophy in dataset.trophies.items()
            if trophy.get("hidden") is True and has_both_languages(trophy.get("title"))
        }
        # The game names a chapter openly, so a trophy called after one gives nothing away.
        self._names = {
            trophy_id: fact_chapters.compile_names(trophy, TROPHY_WORDS)
            for trophy_id, trophy in hidden.items()
            if not any(_read_plain_name(trophy) in title for title in chapter_titles)
        }
        # In a fact the trophy itself rests on, any mention is of the trophy, a name shared with something else too.
        self._own_names: dict[str, dict[str, dict[str, re.Pattern[str]]]] = {}
        for trophy_id, trophy in hidden.items():
            names = fact_chapters.compile_names({"title": trophy["title"]}, TROPHY_WORDS)
            for claim_id in trophy.get("claims") or []:
                self._own_names.setdefault(claim_id, {})[trophy_id] = names

    def find_in_claim(self, claim: dict) -> list[str]:
        """Return the ids of the hidden trophies the text of a fact or of one of its variants names."""
        return _find_named(
            {**self._names, **self._own_names.get(claim["id"], {})}, fact_chapters.list_claim_texts(claim)
        )

    def find_in_texts(self, texts: dict[str, str]) -> list[str]:
        """Return the ids of the hidden trophies named in a text given per language."""
        return _find_named(self._names, texts)


def find_names_in_advice(dataset: Dataset) -> list[str]:
    """Return a line per tip or guide that names a hidden trophy."""
    names = HiddenTrophyNames(dataset)
    texts = (
        *((f"tip {tip_id}", fact_chapters.list_tip_texts(tip)) for tip_id, tip in dataset.tips.items()),
        *((f"guide {guide_id}", fact_chapters.list_guide_texts(guide)) for guide_id, guide in dataset.guides.items()),
    )
    return [
        f"{label}: names hidden trophy {trophy_id}, so say what it is for in place of its name"
        for label, record_texts in texts
        for trophy_id in names.find_in_texts(record_texts)
    ]


def _find_named(names: dict[str, dict[str, re.Pattern[str]]], texts: dict[str, str]) -> list[str]:
    return [
        trophy_id
        for trophy_id, patterns in names.items()
        if any(patterns[lang].search(texts[lang]) for lang in LANGUAGES)
    ]


def _read_plain_name(record: dict) -> str:
    return _read_title(record).strip(fact_chapters.TITLE_EDGE_PUNCTUATION).casefold()


def _read_title(record: dict) -> str:
    title = record.get("title")
    return title["en"] if has_both_languages(title) else ""
