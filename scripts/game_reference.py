"""Vocabularies and field checks of the reference records: control bindings, settings and cheats.

Each check covers the fields of its own kind; the claims, spoiler and chapter of a record are
checked by datamodel, the same way for every kind.
"""

from __future__ import annotations

from typing import NamedTuple

from record_fields import check_bilingual_text, check_menu_path, check_required_flag, has_both_languages

CONTROL_SCHEMES = ("default", "classic", "left_handed")
# The control screens of the game in their in-game order, general holds buttons shared by every screen.
CONTROL_CONTEXTS = ("general", "on_foot", "aiming", "melee", "vehicle", "bicycle", "aircraft", "swimming", "parachute")
SETTING_AUDIENCES = ("all", "newcomer", "classic_gta_player")
# File names of the reference pages, written next to the topic pages, so no topic may take them.
CONTROLS_PAGE_NAME = "controls"
SETTINGS_PAGE_NAME = "settings"
CHEATS_PAGE_NAME = "cheats"
REFERENCE_PAGE_NAMES = (CONTROLS_PAGE_NAME, SETTINGS_PAGE_NAME, CHEATS_PAGE_NAME)
# Every name an input may use: the DualSense buttons, sticks pressed in, the d-pad directions, sticks tilted.
DUALSENSE_BUTTONS = (
    "cross", "circle", "square", "triangle",
    "L1", "L2", "L3", "R1", "R2", "R3",
    "up", "down", "left", "right",
    "options", "create", "touchpad", "ps",
    "left_stick", "right_stick",
)
# Joins buttons pressed at the same time, as in L3+R3.
COMBINATION_SEPARATOR = "+"
# Marks a press that is held down, as in hold:square.
HOLD_PREFIX = "hold:"
# Marks a press tapped twice, as in double:triangle.
DOUBLE_TAP_PREFIX = "double:"
# Every prefix that says how a press is made, at most one per press.
PRESS_MODES = (HOLD_PREFIX, DOUBLE_TAP_PREFIX)
# Mode of a plain single tap, which carries no prefix.
TAP_MODE = ""


class Press(NamedTuple):
    # One of PRESS_MODES, or TAP_MODE for a plain tap.
    mode: str
    buttons: list[str]


def check_control_binding(binding: dict) -> list[str]:
    """Return the problems of a control binding's own fields."""
    problems = []
    if binding.get("scheme") not in CONTROL_SCHEMES:
        problems.append(f"scheme must be one of {CONTROL_SCHEMES}")
    if binding.get("context") not in CONTROL_CONTEXTS:
        problems.append(f"context must be one of {CONTROL_CONTEXTS}")
    problems.extend(check_bilingual_text(binding, "action"))
    problems.extend(_check_press(binding.get("input")))
    return problems


def check_setting(setting: dict) -> list[str]:
    """Return the problems of a setting's own fields."""
    problems = check_menu_path(setting, "path")
    if "default" not in setting:
        problems.append("missing default")
    if "recommended" in setting and not has_both_languages(setting.get("reason")):
        problems.append("recommended needs reason.ru and reason.en")
    if setting.get("audience") not in SETTING_AUDIENCES:
        problems.append(f"audience must be one of {SETTING_AUDIENCES}")
    return problems


def check_cheat(cheat: dict) -> list[str]:
    """Return the problems of a cheat's own fields."""
    problems = []
    sequence = cheat.get("input")
    if not isinstance(sequence, list) or not sequence:
        problems.append("input must be a non-empty list of presses")
    else:
        for press in sequence:
            problems.extend(_check_press(press))
    name = cheat.get("name")
    if not isinstance(name, str) or not name.strip():
        problems.append("needs name, the cheat's name as the game shows it")
    for field in ("effect", "unlock_condition"):
        problems.extend(check_bilingual_text(cheat, field))
    for flag in ("disables_trophies", "disables_saves"):
        problems.extend(check_required_flag(cheat, flag))
    return problems


def _check_press(press: object) -> list[str]:
    if not isinstance(press, str) or not press:
        return ["input must be a button, a combination or a held button"]
    return [f"unknown button '{button}'" for button in parse_press(press).buttons if button not in DUALSENSE_BUTTONS]


def parse_press(press: str) -> Press:
    """Split a press such as hold:L3+R3 into its mode prefix and the buttons pressed together."""
    mode = next((prefix for prefix in PRESS_MODES if press.startswith(prefix)), TAP_MODE)
    return Press(mode, press.removeprefix(mode).split(COMBINATION_SEPARATOR))
