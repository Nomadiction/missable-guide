"""Checks of the Russian text in every record kind, so a rule of Russian typography holds across all of data/."""

from __future__ import annotations

import re
from collections.abc import Iterator, Mapping

# A dollar amount of four digits or more whose thousands are run together or split by commas or plain spaces.
# "$10 200 раз" is read as one amount too, so a count right after a sum needs a word between them.
UNGROUPED_AMOUNT = re.compile(r"\$(?:\d{4,}|\d{1,3}(?:[, ]\d{3})+)(?!\d)")
RUSSIAN = "ru"
# Topic field holding its claims, skipped since the claims are checked as records of their own.
NESTED_RECORDS_FIELD = "claims"


def find_ungrouped_amounts(records_by_kind: Mapping[str, Mapping[str, dict]]) -> list[str]:
    """Return 'kind id: problem' for each Russian dollar amount written without no-break spaces between thousands."""
    problems = []
    for kind, records in records_by_kind.items():
        for record_id, record in records.items():
            for text in _list_russian_texts(record):
                problems.extend(
                    f"{kind} {record_id}: Russian amount '{match.group()}' needs no-break spaces between thousands"
                    for match in UNGROUPED_AMOUNT.finditer(text)
                )
    return problems


def _list_russian_texts(value: object) -> Iterator[str]:
    if isinstance(value, dict):
        for key, item in value.items():
            if key == RUSSIAN and isinstance(item, str):
                yield item
            elif key != NESTED_RECORDS_FIELD:
                yield from _list_russian_texts(item)
    elif isinstance(value, list):
        for item in value:
            yield from _list_russian_texts(item)
