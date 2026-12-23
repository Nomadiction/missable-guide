"""Check project texts against the hard rules of prompts/WRITING-STYLE.PROMPT.txt.

Only the rules a script can decide are here: typography, banned filler and
officialese. Voice, order of argument and word choice stay with the writer.

Usage:
    python scripts/style_lint.py              check every text in the project
    python scripts/style_lint.py FILE...      check the given files
    python scripts/style_lint.py --hook       Claude Code PostToolUse hook: reads the
                                              event from stdin, exit code 2 on errors
"""

from __future__ import annotations

import json
import os
import re
import sys
from collections.abc import Iterator
from pathlib import Path

from exit_codes import EXIT_HOOK_FEEDBACK, EXIT_OK, EXIT_STYLE_PROBLEMS

PROJECT_ROOT = Path(__file__).resolve().parent.parent
CHECKED_SUFFIXES = (".md", ".yaml")
# Folders the linter skips. prompts/ holds the owner's originals, which quote the very things they ban.
SKIPPED_DIRS = ("prompts", "evidence", ".git", "node_modules", "scripts")
# memory/status.md is a log that names banned words when it reports on them.
SKIPPED_FILES = ("memory/status.md",)

BANNED_CHARS = {
    "–": "короткое тире",
    "—": "длинное тире",
    "«": "кавычка-ёлочка",
    "»": "кавычка-ёлочка",
}

BANNED_PHRASES = (
    "важно отметить",
    "следует подчеркнуть",
    "играет ключевую роль",
    "в современном мире",
    "стоит упомянуть",
    "it is important to note",
    "plays a crucial role",
    "it is worth mentioning",
    "delve into",
)

# Whole words only: "появляется" must not trip the rule for "является".
OFFICIALESE = (
    (re.compile(r"(?<![а-яё])данн(ый|ая|ое|ые|ого|ой|ому|ым|ых|ую)(?![а-яё])", re.IGNORECASE), "канцелярит \"данный\""),
    (re.compile(r"(?<![а-яё])осуществ[а-яё]*", re.IGNORECASE), "канцелярит \"осуществить\""),
    (re.compile(r"(?<![а-яё])явля(ет|ют)ся(?![а-яё])", re.IGNORECASE), "канцелярит \"является\""),
)

# "данные" as a noun is everywhere in a data project and is not officialese.
ALLOWED_WORDS = re.compile(r"(?<![а-яё])данны(е|х|м|ми)(?![а-яё])", re.IGNORECASE)

BOOKISH_IN_DOCUMENTS = (
    (re.compile(r"(?<![а-яё])ибо(?![а-яё])", re.IGNORECASE), "\"ибо\" в документе, нужно \"так как\""),
    (re.compile(r"(?<![а-яё])дабы(?![а-яё])", re.IGNORECASE), "\"дабы\" в документе, нужно \"чтобы\""),
)

FENCE = re.compile(r"^\s*```")
INLINE_CODE = re.compile(r"`[^`]*`")


def main(argv: list[str]) -> int:
    hook_mode = "--hook" in argv
    if hook_mode:
        files = _read_hook_target_files()
    else:
        named = [Path(arg) for arg in argv if not arg.startswith("--")]
        files = [path for path in named if _is_style_checked(path)] if named else _collect_project_files()

    problems = [problem for path in files for problem in lint_file(path)]
    for problem in problems:
        print(problem, file=sys.stderr)
    if not problems:
        if not hook_mode:
            print(f"style OK, files checked: {len(files)}")
        return EXIT_OK
    print("Стиль: исправь по prompts/WRITING-STYLE.PROMPT.txt и сохрани файл заново.", file=sys.stderr)
    return EXIT_HOOK_FEEDBACK if hook_mode else EXIT_STYLE_PROBLEMS


def _read_hook_target_files() -> list[Path]:
    event = json.load(sys.stdin)
    file_path = (event.get("tool_input") or {}).get("file_path")
    if not file_path:
        return []
    path = Path(file_path)
    return [path] if path.is_file() and _is_style_checked(path) else []


def _collect_project_files() -> list[Path]:
    files = []
    for folder, subfolders, names in os.walk(PROJECT_ROOT):
        # A skipped folder is not walked at all: node_modules alone holds more files than the rest of the project.
        subfolders[:] = [name for name in subfolders if name not in SKIPPED_DIRS]
        files.extend(path for path in (Path(folder, name) for name in names) if _is_style_checked(path))
    return sorted(files)


def _is_style_checked(path: Path) -> bool:
    if path.suffix not in CHECKED_SUFFIXES:
        return False
    try:
        relative = path.resolve().relative_to(PROJECT_ROOT)
    except ValueError:
        return False
    if relative.as_posix() in SKIPPED_FILES:
        return False
    return not any(part in SKIPPED_DIRS for part in relative.parts)


def lint_file(path: Path) -> list[str]:
    text = path.read_text(encoding="utf-8")
    return [f"{path}:{number}: {problem}" for number, problem in lint_text(text)]


def lint_text(text: str) -> list[tuple[int, str]]:
    """Return (line number, problem) pairs. Fenced code blocks and inline code are skipped."""
    return [(number, problem) for number, line in _iterate_prose_lines(text) for problem in _find_line_problems(line)]


def _iterate_prose_lines(text: str) -> Iterator[tuple[int, str]]:
    """Yield (line number, line) outside fenced blocks, with inline code removed."""
    in_fence = False
    for number, raw_line in enumerate(text.splitlines(), start=1):
        if FENCE.match(raw_line):
            in_fence = not in_fence
            continue
        if not in_fence:
            yield number, INLINE_CODE.sub("", raw_line)


def _find_line_problems(line: str) -> list[str]:
    lowered = line.lower()
    without_allowed = ALLOWED_WORDS.sub("", line)
    return [
        *(name for char, name in BANNED_CHARS.items() if char in line),
        *(f"шаблонная связка \"{phrase}\"" for phrase in BANNED_PHRASES if phrase in lowered),
        *(name for pattern, name in OFFICIALESE + BOOKISH_IN_DOCUMENTS if pattern.search(without_allowed)),
    ]


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
