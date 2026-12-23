import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import style_lint  # noqa: E402


def collect_style_problems(text):
    return [problem for _, problem in style_lint.lint_text(text)]


class Typography(unittest.TestCase):
    def test_dashes_and_guillemets_are_reported(self):
        self.assertIn("длинное тире", collect_style_problems("Суть — в проверке."))
        self.assertIn("короткое тире", collect_style_problems("Главы 1–2."))
        self.assertIn("кавычка-ёлочка", collect_style_problems("Кнопка «Карта»."))

    def test_hyphen_and_straight_quotes_pass(self):
        self.assertEqual(collect_style_problems('Кнопка "Карта", по второму - 5.'), [])


class ProjectFiles(unittest.TestCase):
    def test_skipped_folders_and_other_kinds_of_files_are_left_out(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder).resolve()
            for name in ("docs/a.md", "data/b.yaml", "docs/c.txt", "project/node_modules/d.md", "prompts/e.md"):
                path = root / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text("", encoding="utf-8")
            with mock.patch.object(style_lint, "PROJECT_ROOT", root):
                files = [path.relative_to(root).as_posix() for path in style_lint._collect_project_files()]
        self.assertEqual(files, ["data/b.yaml", "docs/a.md"])


class Officialese(unittest.TestCase):
    def test_officialese_is_reported(self):
        self.assertTrue(collect_style_problems("Это является фактом."))
        self.assertTrue(collect_style_problems("Данный факт проверен."))
        self.assertTrue(collect_style_problems("Было осуществлено проведение проверки."))

    def test_lookalike_words_pass(self):
        self.assertEqual(collect_style_problems("Появляется папка, в ней лежат данные и файлы данных."), [])

    def test_bookish_connectors_are_reported_in_documents(self):
        self.assertTrue(collect_style_problems("Берём YAML, ибо так проще."))


class Filler(unittest.TestCase):
    def test_filler_is_reported_in_both_languages(self):
        self.assertTrue(collect_style_problems("Важно отметить, что игра вышла."))
        self.assertTrue(collect_style_problems("It is important to note that the game is out."))


class CodeIsSkipped(unittest.TestCase):
    def test_fenced_blocks_and_inline_code_are_not_checked(self):
        text = "Текст.\n```\nа — б\n```\nКлюч `a — b` в порядке."
        self.assertEqual(collect_style_problems(text), [])


if __name__ == "__main__":
    unittest.main()
