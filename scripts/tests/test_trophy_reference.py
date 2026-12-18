import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import datamodel  # noqa: E402
import manual_labels  # noqa: E402
import manual_reference_pages  # noqa: E402
from markdown_table import map_rows_by_first_cell  # noqa: E402
from test_datamodel import DataDirectory, build_claim, build_reference_claims, collect_validation_errors  # noqa: E402
from test_story_reference import build_chapter, build_mission  # noqa: E402


def build_trophy(trophy_id, claims=("v",), **extra):
    record = {
        "id": trophy_id,
        "title": {"ru": trophy_id, "en": trophy_id},
        "spoiler": 1,
        "chapter_min": 1,
        "claims": list(claims),
        "grade": "bronze",
    }
    record.update(extra)
    return record


def build_story():
    return {
        "chapters": [build_chapter("ch1", 1), build_chapter("ch2", 2)],
        "missions": [build_mission("opening"), build_mission("heist", chapter="ch2", chapter_min=2)],
    }


def collect_trophy_errors(trophies):
    return collect_validation_errors([build_claim("v")], trophies=trophies, **build_story())


class TrophyRecords(unittest.TestCase):
    def test_sound_trophy_passes(self):
        trophy = build_trophy("trust", hidden=True, missions=["heist"], chapter_min=2)
        self.assertEqual(collect_trophy_errors([trophy]), [])

    def test_title_needs_both_languages(self):
        errors = collect_trophy_errors([build_trophy("trust", title={"en": "Trust"})])
        self.assertIn("trophy trust: needs title.ru and title.en", errors)

    def test_grade_comes_from_the_list(self):
        errors = collect_trophy_errors([build_trophy("trust", grade="diamond")])
        self.assertIn("trophy trust: grade must be one of ('bronze', 'silver', 'gold', 'platinum')", errors)

    def test_hidden_may_be_left_out(self):
        self.assertEqual(collect_trophy_errors([build_trophy("trust")]), [])

    def test_hidden_is_a_flag(self):
        errors = collect_trophy_errors([build_trophy("trust", hidden="yes")])
        self.assertIn("trophy trust: hidden must be true or false", errors)

    def test_mission_must_be_known(self):
        errors = collect_trophy_errors([build_trophy("trust", missions=["nowhere"])])
        self.assertIn("trophy trust: unknown mission nowhere", errors)

    def test_missions_must_be_a_list(self):
        errors = collect_trophy_errors([build_trophy("trust", missions="heist")])
        self.assertIn("trophy trust: missions must be a list of mission ids", errors)

    def test_missions_must_be_ids(self):
        errors = collect_trophy_errors([build_trophy("trust", missions=[{"id": "heist"}])])
        self.assertIn("trophy trust: missions must be a list of mission ids", errors)

    def test_trophy_may_not_open_before_the_chapter_of_its_mission(self):
        errors = collect_trophy_errors([build_trophy("trust", missions=["heist"])])
        self.assertIn("trophy trust: chapter_min 1 comes before chapter 2 of mission heist", errors)

    def test_yes_or_no_chapter_min_is_not_compared_with_the_mission_chapter(self):
        errors = collect_trophy_errors([build_trophy("trust", missions=["heist"], chapter_min=True)])
        self.assertFalse([error for error in errors if "comes before chapter" in error], errors)

    def test_topic_may_not_take_the_page_name(self):
        errors = collect_validation_errors([build_claim("v")], topic_id="trophy-list")
        self.assertIn("topic trophy-list: topic id 'trophy-list' is taken by a built manual page", errors)


class TrophyPage(unittest.TestCase):
    labels = manual_labels.REFERENCE_LABELS["ru"]

    def build_page(self, trophies):
        with DataDirectory(build_reference_claims(), trophies=trophies, **build_story()) as root:
            dataset = datamodel.load_dataset(root)
            self.assertEqual(datamodel.validate_dataset(dataset), [])
            pages = dict(manual_reference_pages.render_reference_pages(dataset, "ru"))
        return pages["trophy-list"]

    def test_row_shows_grade_hidden_flag_and_mission(self):
        page = self.build_page([build_trophy("trust", hidden=True, missions=["opening"])])
        expected = [self.labels["grades"]["bronze"], self.labels["hidden_yes"], "opening"]
        self.assertEqual(map_rows_by_first_cell(page)["trust"][1:], expected)

    def test_unknown_hidden_flag_leaves_the_cell_empty(self):
        page = self.build_page([build_trophy("trust", grade="platinum")])
        self.assertEqual(map_rows_by_first_cell(page)["trust"][1:3], [self.labels["grades"]["platinum"], ""])

    def test_open_trophy_says_so(self):
        page = self.build_page([build_trophy("trust", hidden=False)])
        self.assertEqual(map_rows_by_first_cell(page)["trust"][2], self.labels["hidden_no"])

    def test_hidden_mission_is_not_named(self):
        mission_hidden = build_story()
        mission_hidden["missions"][0]["claims"] = ["v", "u"]
        trophies = [build_trophy("t", missions=["opening"])]
        with DataDirectory(build_reference_claims(), trophies=trophies, **mission_hidden) as root:
            pages = dict(manual_reference_pages.render_reference_pages(datamodel.load_dataset(root), "ru"))
        self.assertEqual(map_rows_by_first_cell(pages["trophy-list"])["t"][3], "")


if __name__ == "__main__":
    unittest.main()
