import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from test_datamodel import build_claim, collect_validation_errors  # noqa: E402
from test_location_reference import build_anchor, build_location, build_places  # noqa: E402
from test_story_reference import build_chapter, build_mission  # noqa: E402
from test_trophy_reference import build_trophy  # noqa: E402

NAMING_TEXT = {"ru": "Откроется после Late Job.", "en": "Opens after Late Job."}
NAMES_LATE_JOB = "claim v: names mission late-job of chapter 2, so it needs chapter_min 2"


def build_late_job(**extra):
    """A chapter 2 mission the app hides from a chapter 1 player, as every mission of level 2 is."""
    record = {"chapter": "ch2", "title": {"ru": "Late Job", "en": "Late Job"}, "spoiler": 2, "chapter_min": 2, **extra}
    return build_mission("late-job", **record)


def collect_errors(claim, tips=(), mission=None):
    chapters = [build_chapter("ch1", 1), build_chapter("ch2", 2)]
    missions = [mission or build_late_job()]
    return collect_validation_errors([claim], tips=tips, chapters=chapters, missions=missions)


def build_tip(**extra):
    advice = {"ru": "Да.", "en": "Yes."}
    return {"id": "t", "topic": "topic", "priority": 1, "advice": advice, "based_on": ["v"], **extra}


class NamedRecords(unittest.TestCase):
    def test_fact_of_an_early_topic_may_not_name_a_later_mission(self):
        self.assertIn(NAMES_LATE_JOB, collect_errors(build_claim("v", statement=NAMING_TEXT)))

    def test_fact_with_the_chapter_of_the_mission_passes(self):
        claim = build_claim("v", statement=NAMING_TEXT, spoiler=2, chapter_min=2)
        self.assertEqual(collect_errors(claim), [])

    def test_variant_that_names_a_later_mission_counts_too(self):
        variant = {"statement": NAMING_TEXT, "sources": [{"source": "d1", "note": "другое"}]}
        claim = build_claim("v", status="disputed", variants=[variant])
        self.assertIn(NAMES_LATE_JOB, collect_errors(claim))

    def test_unverified_fact_is_shown_nowhere_and_spoils_nothing(self):
        claim = build_claim("v", status="unverified", sources=("d1",), statement=NAMING_TEXT)
        self.assertNotIn(NAMES_LATE_JOB, collect_errors(claim))

    def test_title_is_found_in_another_case_and_without_its_punctuation(self):
        mission = build_late_job(title={"ru": "Late Job!", "en": "Late Job!"})
        statement = {"ru": "Откроется после late job.", "en": "Opens after LATE JOB."}
        self.assertIn(NAMES_LATE_JOB, collect_errors(build_claim("v", statement=statement), mission=mission))

    def test_title_inside_a_longer_word_is_not_a_name(self):
        statement = {"ru": "Откроется после Late Jobs.", "en": "Opens after Late Jobsworth."}
        self.assertEqual(collect_errors(build_claim("v", statement=statement)), [])

    def test_record_shown_in_every_mode_hides_nothing_to_name(self):
        mission = build_late_job(spoiler=1)
        self.assertEqual(collect_errors(build_claim("v", statement=NAMING_TEXT), mission=mission), [])

    def test_tip_may_not_name_a_later_mission(self):
        advice = {"ru": "Сначала Late Job.", "en": "Do Late Job first."}
        errors = collect_errors(build_claim("v"), tips=[build_tip(advice=advice)])
        self.assertIn("tip t: names mission late-job of chapter 2, so it needs chapter_min 2", errors)

    def test_later_trophy_is_a_name_too(self):
        trophy = build_trophy("spin", title={"ru": "Spin On This!", "en": "Spin On This!"}, spoiler=2, chapter_min=2)
        statement = {"ru": "Трофей Spin On This.", "en": "The Spin On This trophy."}
        errors = collect_validation_errors(
            [build_claim("v", statement=statement)], trophies=[trophy], chapters=[build_chapter("ch1", 1)]
        )
        self.assertIn("claim v: names trophy spin of chapter 2, so it needs chapter_min 2", errors)

    def test_later_location_is_a_name_too(self):
        title = {"ru": "Caledonia Boulevard Garage", "en": "Caledonia Boulevard Garage"}
        location = build_location("garage", title=title, spoiler=2, chapter_min=2)
        statement = {"ru": "Гараж Caledonia Boulevard garage.", "en": "The Caledonia Boulevard garage."}
        errors = collect_validation_errors(
            [build_claim("v", statement=statement)], regions=build_places(), anchors=[build_anchor()],
            locations=[location],
        )
        self.assertIn("claim v: names location garage of chapter 2, so it needs chapter_min 2", errors)

    def test_common_title_alone_is_not_a_name(self):
        mission = build_late_job(title_is_common=True)
        self.assertEqual(collect_errors(build_claim("v", statement=NAMING_TEXT), mission=mission), [])

    def test_common_title_after_its_kind_word_is_a_name(self):
        mission = build_late_job(title_is_common=True)
        statement = {"ru": "Откроется в миссии Late Job.", "en": "Opens after it."}
        self.assertIn(NAMES_LATE_JOB, collect_errors(build_claim("v", statement=statement), mission=mission))

    def test_common_title_before_its_kind_word_is_a_name(self):
        mission = build_late_job(title_is_common=True)
        statement = {"ru": "Откроется после неё.", "en": 'Opens after the "Late Job" mission.'}
        self.assertIn(NAMES_LATE_JOB, collect_errors(build_claim("v", statement=statement), mission=mission))


    def test_common_title_next_to_another_kind_word_is_not_a_name(self):
        mission = build_late_job(title_is_common=True)
        statement = {"ru": "Трофей Late Job за другое.", "en": "The Late Job trophy is another thing."}
        self.assertEqual(collect_errors(build_claim("v", statement=statement), mission=mission), [])

    def test_kind_word_and_common_title_in_two_versions_are_not_a_name(self):
        mission = build_late_job(title_is_common=True)
        variant = {"statement": {"ru": "Late Job.", "en": "Late Job."}, "sources": [{"source": "d1", "note": "другое"}]}
        statement = {"ru": "Откроется в миссии", "en": "Opens in a mission"}
        claim = build_claim("v", status="disputed", statement=statement, variants=[variant])
        self.assertEqual(collect_errors(claim, mission=mission), [])

    def test_common_title_flag_is_true_or_false(self):
        mission = build_late_job(title_is_common="false")
        errors = collect_errors(build_claim("v"), mission=mission)
        self.assertIn("mission late-job: title_is_common must be true or false", errors)

class OwnChapter(unittest.TestCase):
    def test_chapter_above_the_topic_needs_a_level_the_chapter_rule_applies_to(self):
        errors = collect_errors(build_claim("v", spoiler=1, chapter_min=2))
        self.assertIn("claim v: chapter_min above its topic's needs spoiler 2 or more", errors)

    def test_chapter_may_not_come_before_the_topic(self):
        errors = collect_errors(build_claim("v", spoiler=2, chapter_min=0))
        self.assertIn("claim v: chapter_min 0 is before chapter 1 of its topic", errors)

    def test_chapter_must_be_a_whole_number(self):
        errors = collect_errors(build_claim("v", spoiler=2, chapter_min=True))
        self.assertIn("claim v: chapter_min must be a whole number", errors)

    def test_tip_opens_no_earlier_than_its_latest_claim(self):
        claim = build_claim("v", statement=NAMING_TEXT, spoiler=2, chapter_min=2)
        errors = collect_errors(claim, tips=[build_tip(spoiler=2)])
        self.assertIn("tip t: chapter 1 is before chapter 2 of its claims", errors)
        self.assertEqual(collect_errors(claim, tips=[build_tip(spoiler=2, chapter_min=2)]), [])


if __name__ == "__main__":
    unittest.main()
