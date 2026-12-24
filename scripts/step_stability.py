"""Stability of the step numbers of released guides.

The app keeps the steps a player has done by their numbers, so a released number must stay with its action. A new step
takes a free number and stands anywhere in the list, since the app counts steps by their place.
"""

from __future__ import annotations

from collections.abc import Callable
from difflib import SequenceMatcher

from fact_dataset import Dataset
from guide_reference import is_step_number
from record_fields import is_list_of_text

# Key of the released steps in the registry: a guide's id to its step numbers, each with the English text it was
# released with, or null once the step is gone.
GUIDE_STEPS_KEY = "guide_steps"
# Share of common words that makes two texts the same action reworded. Steps of one guide hardly ever share that many,
# while an ordinary edit of a step keeps more. How it was measured: docs/design/03-bundle.md.
SAME_ACTION_RATIO = 0.5
HOW_TO_CHANGE_A_STEP = (
    "give a new step a free n, or, if the action is the same, "
    f"write its new text for it under {GUIDE_STEPS_KEY} in released_ids.yaml"
)


def check_released_steps(released: dict, dataset: Dataset, find_current_id: Callable[[str], str]) -> list[str]:
    """Return a line per released step number that now stands for another action.

    find_current_id names the guide the marks of a released one have moved to. A guide gone without a replacement is
    left to the check of ids.
    """
    problems = []
    for guide_id, released_texts in released.items():
        guide = dataset.guides.get(find_current_id(guide_id))
        if guide:
            problems += [f"guide {guide['id']}: {line}" for line in _find_changed_numbers(released_texts, guide)]
    return problems


def add_released_steps(released: dict, dataset: Dataset, find_current_id: Callable[[str], str]) -> dict:
    """Return the steps of the current guides. The number of a step that is gone stays, with None for its text."""
    taken_numbers: dict[str, set[int]] = {}
    for guide_id, texts in released.items():
        taken_numbers.setdefault(find_current_id(guide_id), set()).update(texts)
    return {
        guide_id: _list_numbers(taken_numbers.get(guide_id, set()), _read_step_texts(guide))
        for guide_id, guide in dataset.guides.items()
    }


def is_sound_step_registry(value: object) -> bool:
    return isinstance(value, dict) and all(
        isinstance(texts, dict)
        and all(is_step_number(number) for number in texts)
        and is_list_of_text([text for text in texts.values() if text is not None])
        for texts in value.values()
    )


def _list_numbers(taken: set[int], texts: dict[int, str]) -> dict[int, str | None]:
    return {number: texts.get(number) for number in sorted(taken | set(texts))}


def _read_step_texts(guide: dict) -> dict[int, str]:
    return {step["n"]: step["en"] for step in guide["steps"]}


def _find_changed_numbers(released_texts: dict[int, str | None], guide: dict) -> list[str]:
    current_texts = _read_step_texts(guide)
    problems = []
    for number, released_text in released_texts.items():
        if number not in current_texts:
            continue
        if released_text is None:
            problems.append(f"step n {number} belonged to a released step that is gone: {HOW_TO_CHANGE_A_STEP}")
            continue
        likeness = {n: _measure_likeness(released_text, text) for n, text in current_texts.items()}
        closest = max(likeness, key=likeness.get)
        if likeness[closest] > likeness[number] and likeness[closest] >= SAME_ACTION_RATIO:
            problems.append(f"released step n {number} is now n {closest}: {HOW_TO_CHANGE_A_STEP}")
        elif likeness[number] < SAME_ACTION_RATIO:
            problems.append(f"step n {number} is no longer the released one: {HOW_TO_CHANGE_A_STEP}")
    return problems


def _measure_likeness(one: str, other: str) -> float:
    """The share of words two texts have in common in the same order, from 0 to 1."""
    return SequenceMatcher(None, one.lower().split(), other.lower().split(), autojunk=False).ratio()
