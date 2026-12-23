import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import build_manual  # noqa: E402
import datamodel  # noqa: E402
import manual_labels  # noqa: E402
import manual_reference_pages  # noqa: E402
import story_reference  # noqa: E402
from markdown_table import map_rows_by_first_cell  # noqa: E402
from test_datamodel import DataDirectory, build_claim, build_reference_claims, collect_validation_errors  # noqa: E402


def build_chapter(chapter_id, number, claims=("v",), **extra):
    record = {
        "id": chapter_id,
        "title": {"ru": f"Глава {number}", "en": f"Chapter {number}"},
        "spoiler": 1,
        "chapter_min": number,
        "claims": list(claims),
        "number": number,
    }
    record.update(extra)
    return record


def build_mission(mission_id, chapter="ch1", claims=("v",), **extra):
    record = {
        "id": mission_id,
        "title": {"ru": mission_id, "en": mission_id},
        "spoiler": 1,
        "chapter_min": 1,
        "claims": list(claims),
        "chapter": chapter,
        "type": "main",
        "playable": "jason",
        "missable": False,
    }
    record.update(extra)
    return record


def build_ending(ending_id, claims=("v",), **extra):
    record = {
        "id": ending_id,
        "title": {"ru": "Концовка", "en": "Ending"},
        "spoiler": 3,
        "chapter_min": 5,
        "claims": list(claims),
        "requirements": [{"ru": "Выстрелить.", "en": "Shoot.", "claim": "v"}],
        "outcome": {"ru": "Свобода.", "en": "Freedom."},
    }
    record.update(extra)
    return record


def build_story_chapters():
    return [build_chapter("ch1", 1), build_chapter("ch2", 2)]


def collect_story_errors(missions=(), endings=(), chapters=None):
    chapters = build_story_chapters() if chapters is None else chapters
    return collect_validation_errors([build_claim("v")], chapters=chapters, missions=missions, endings=endings)


class StoryRecords(unittest.TestCase):
    def test_sound_records_pass(self):
        missions = [
            build_mission("gone-fishing"),
            build_mission("tourist-trap", prerequisites=["gone-fishing"]),
            build_mission("rum", type="optional", missable=True, closes_when="tourist-trap"),
            build_mission("kirk", type="stranger", giver="Kirk", playable="both"),
            build_mission("call", chapter="ch2", type="optional", missable=True, closes_when="timed"),
            build_mission("errand", type="optional", missable=True, closes_when="end_of_chapter"),
            build_mission("party", chapter="ch2", type="stranger", giver="Eddie", missable=True),
        ]
        chapters = [build_chapter("ch1", 1, point_of_no_return="tourist-trap"), build_chapter("ch2", 2)]
        self.assertEqual(collect_story_errors(missions, [build_ending("best")], chapters), [])

    def test_unknown_mission_type_is_rejected(self):
        errors = collect_story_errors([build_mission("m", type="side")])
        self.assertTrue(any("mission m: type must be one of" in error for error in errors), errors)

    def test_mission_must_belong_to_a_known_chapter(self):
        errors = collect_story_errors([build_mission("m", chapter="ch9")])
        self.assertIn("mission m: unknown chapter 'ch9'", errors)

    def test_hero_is_optional_but_must_be_known(self):
        unknown = collect_story_errors([build_mission("m", playable="niko")])
        without_hero = build_mission("m")
        del without_hero["playable"]
        absent = collect_story_errors([without_hero])
        self.assertTrue(any("mission m: playable must be one of" in error for error in unknown), unknown)
        self.assertEqual(absent, [])

    def test_missable_may_be_left_out_when_sources_do_not_say(self):
        unknown = build_mission("m", type="stranger", giver="Kirk")
        del unknown["missable"]
        self.assertEqual(collect_story_errors([unknown]), [])

    def test_closing_needs_missable_even_when_missable_is_unknown(self):
        unknown = build_mission("m", closes_when="timed")
        del unknown["missable"]
        self.assertIn("mission m: closes_when needs missable: true", collect_story_errors([unknown]))

    def test_missable_must_be_true_or_false(self):
        errors = collect_story_errors([build_mission("m", missable="yes")])
        self.assertIn("mission m: missable must be true or false", errors)

    def test_closing_mission_must_exist(self):
        errors = collect_story_errors([build_mission("m", missable=True, closes_when="nowhere")])
        self.assertIn("mission m: closes_when 'nowhere' is not a mission, end_of_chapter or timed", errors)

    def test_closing_mission_cannot_come_from_an_earlier_chapter(self):
        missions = [build_mission("early"), build_mission("late", chapter="ch2", missable=True, closes_when="early")]
        errors = collect_story_errors(missions)
        self.assertIn("mission late: closes_when 'early' comes from an earlier chapter", errors)

    def test_mission_that_is_not_missable_cannot_close(self):
        errors = collect_story_errors([build_mission("m", closes_when="end_of_chapter")])
        self.assertIn("mission m: closes_when needs missable: true", errors)

    def test_prerequisite_must_be_a_known_mission(self):
        errors = collect_story_errors([build_mission("m", prerequisites=["ghost"])])
        self.assertIn("mission m: unknown prerequisite 'ghost'", errors)

    def test_stranger_mission_needs_a_giver(self):
        errors = collect_story_errors([build_mission("m", type="stranger")])
        self.assertIn("mission m: a stranger mission needs giver", errors)

    def test_mission_needs_a_title_in_both_languages(self):
        errors = collect_story_errors([build_mission("m", title={"ru": "Миссия"})])
        self.assertIn("mission m: needs title.ru and title.en", errors)

    def test_point_of_no_return_must_be_a_mission_of_the_same_chapter(self):
        chapters = [build_chapter("ch1", 1, point_of_no_return="later"), build_chapter("ch2", 2)]
        errors = collect_story_errors([build_mission("later", chapter="ch2")], chapters=chapters)
        self.assertIn("chapter ch1: point_of_no_return 'later' is not a mission of this chapter", errors)

    def test_chapter_numbers_do_not_repeat(self):
        errors = collect_story_errors(chapters=[build_chapter("ch1", 1), build_chapter("ch1-again", 1)])
        self.assertIn("chapter ch1-again: number 1 is taken by chapter ch1", errors)

    def test_chapter_number_is_a_whole_number_from_zero(self):
        errors = collect_story_errors(chapters=[build_chapter("ch1", -1)])
        self.assertIn("chapter ch1: number must be a whole number from 0", errors)

    def test_missable_claim_naming_a_missable_mission_belongs_to_it(self):
        claim = build_claim("deadline", missable=True, statement={"ru": "Успейте на Rum.", "en": "Do Rum in time."})
        rum = build_mission("rum", type="optional", missable=True, title={"ru": "Rum", "en": "Rum"})
        problem = "mission rum: missable claim 'deadline' names the mission and is not in its claims"
        story = {"chapters": build_story_chapters()}
        self.assertIn(problem, collect_validation_errors([build_claim("v"), claim], missions=[rum], **story))
        cited = {**rum, "claims": ["v", "deadline"]}
        self.assertEqual(collect_validation_errors([build_claim("v"), claim], missions=[cited], **story), [])

    def test_claim_naming_a_mission_stays_apart_unless_both_can_be_missed(self):
        statement = {"ru": "Успейте на Rum.", "en": "Do Rum in time."}
        title = {"ru": "Rum", "en": "Rum"}
        for claim_missable, mission_missable in ((None, True), (True, False)):
            flag = {} if claim_missable is None else {"missable": claim_missable}
            claims = [build_claim("v"), build_claim("deadline", statement=statement, **flag)]
            rum = build_mission("rum", type="optional", missable=mission_missable, title=title)
            with self.subTest(claim=claim_missable, mission=mission_missable):
                self.assertEqual(
                    collect_validation_errors(claims, missions=[rum], chapters=build_story_chapters()), []
                )

    def test_ending_is_always_spoiler_three(self):
        errors = collect_story_errors(endings=[build_ending("best", spoiler=2)])
        self.assertIn("ending best: spoiler must be 3", errors)

    def test_ending_requirement_rests_on_one_of_its_claims(self):
        requirements = [{"ru": "Выстрелить.", "en": "Shoot.", "claim": "elsewhere"}]
        errors = collect_story_errors(endings=[build_ending("best", requirements=requirements)])
        self.assertIn("ending best: requirement claim 'elsewhere' is not in claims", errors)

    def test_ending_needs_requirements_and_an_outcome(self):
        errors = collect_story_errors(endings=[build_ending("best", requirements=[], outcome={"ru": "Свобода."})])
        self.assertIn("ending best: needs requirements", errors)
        self.assertIn("ending best: needs outcome.ru and outcome.en", errors)

    def test_story_records_rest_on_known_claims(self):
        errors = collect_story_errors([build_mission("m", claims=("ghost",))])
        self.assertIn("mission m: unknown claim 'ghost'", errors)

    def test_topic_may_name_the_chapter_it_is_about(self):
        errors = collect_validation_errors([build_claim("v")], topic_chapter="ch1", chapters=build_story_chapters())
        self.assertEqual(errors, [])

    def test_topic_chapter_must_exist(self):
        errors = collect_validation_errors([build_claim("v")], topic_chapter="ch9", chapters=build_story_chapters())
        self.assertIn("topic topic: unknown chapter 'ch9'", errors)

    def test_topic_opens_with_the_chapter_it_is_about(self):
        errors = collect_validation_errors([build_claim("v")], topic_chapter="ch2", chapters=build_story_chapters())
        self.assertIn("topic topic: chapter_min must be 2, the number of chapter 'ch2'", errors)

    def test_topic_cannot_take_the_name_of_a_story_page(self):
        for page_name in ("missions", "endings"):
            errors = collect_validation_errors([build_claim("v")], topic_id=page_name)
            self.assertIn(f"topic {page_name}: topic id '{page_name}' is taken by a built manual page", errors)


class StoryPages(unittest.TestCase):
    labels = manual_labels.REFERENCE_LABELS["ru"]

    def build_pages(self, chapters=None, missions=(), endings=()):
        chapters = build_story_chapters() if chapters is None else chapters
        with DataDirectory(build_reference_claims(), chapters=chapters, missions=missions, endings=endings) as root:
            dataset = datamodel.load_dataset(root)
            self.assertEqual(datamodel.validate_dataset(dataset), [])
            pages = dict(manual_reference_pages.render_reference_pages(dataset, "ru"))
            report = build_manual.render_coverage(dataset)
        return pages, report

    def test_missions_follow_chapter_numbers_not_the_file_order(self):
        chapters = [build_chapter("ch2", 2), build_chapter("ch1", 1)]
        missions = [build_mission("late", chapter="ch2"), build_mission("early")]
        pages, _ = self.build_pages(chapters, missions)
        headings = [line for line in pages["missions"].splitlines() if line.startswith("## ")]
        self.assertEqual(headings, ["## Глава 1", "## Глава 2"])

    def test_chapter_heading_names_the_point_of_no_return(self):
        chapters = [build_chapter("ch1", 1, point_of_no_return="trap"), build_chapter("ch2", 2)]
        missions = [build_mission("trap", title={"ru": "Tourist Trap", "en": "Tourist Trap"})]
        pages, _ = self.build_pages(chapters, missions)
        self.assertIn(self.labels["point_of_no_return"].format(mission="Tourist Trap"), pages["missions"])

    def test_closing_column_says_when_a_mission_is_gone(self):
        missions = [
            build_mission("trap"),
            build_mission("rum", type="optional", missable=True, closes_when="trap"),
            build_mission("errand", type="optional", missable=True, closes_when="end_of_chapter"),
            build_mission("call", type="optional", missable=True, closes_when="timed"),
            build_mission("party", type="optional", missable=True),
        ]
        rows = map_rows_by_first_cell(self.build_pages(missions=missions)[0]["missions"])
        self.assertEqual(rows["trap"][-1], self.labels["not_missable"])
        self.assertEqual(rows["rum"][-1], self.labels["closes_with"].format(mission="trap"))
        self.assertEqual(rows["errand"][-1], self.labels["closing_events"]["end_of_chapter"])
        self.assertEqual(rows["call"][-1], self.labels["closing_events"]["timed"])
        self.assertEqual(rows["party"][-1], self.labels["closes_unknown"])

    def test_closing_column_says_so_when_sources_do_not_know(self):
        unknown = build_mission("kirk", type="stranger", giver="Kirk")
        del unknown["missable"]
        rows = map_rows_by_first_cell(self.build_pages(missions=[unknown])[0]["missions"])
        self.assertEqual(rows["kirk"][-1], self.labels["missable_unknown"])

    def test_row_shows_type_hero_and_what_opens_the_mission(self):
        without_hero = build_mission("heist", type="heist", prerequisites=["prep"])
        del without_hero["playable"]
        rows = map_rows_by_first_cell(self.build_pages(missions=[build_mission("prep"), without_hero])[0]["missions"])
        self.assertEqual(rows["prep"][1:3], [self.labels["mission_types"]["main"], self.labels["heroes"]["jason"]])
        self.assertEqual(rows["heist"][1:4], [self.labels["mission_types"]["heist"], self.labels["hero_unknown"], "prep"])

    def test_mission_on_an_unverified_claim_stays_off_the_page(self):
        missions = [build_mission("shown"), build_mission("rumour", claims=("v", "u"))]
        pages, report = self.build_pages(missions=missions)
        self.assertIn("| shown |", pages["missions"])
        self.assertNotIn("rumour", pages["missions"])
        self.assertIn("- `rumour` (missions)", report)

    def test_hidden_mission_is_not_named_as_point_of_no_return(self):
        chapters = [build_chapter("ch1", 1, point_of_no_return="trap"), build_chapter("ch2", 2)]
        missions = [build_mission("open"), build_mission("trap", claims=("v", "u"))]
        pages, _ = self.build_pages(chapters, missions)
        self.assertNotIn("trap", pages["missions"])
        unconfirmed = self.labels["mission_unconfirmed"]
        self.assertIn(self.labels["point_of_no_return"].format(mission=unconfirmed), pages["missions"])

    def test_hidden_mission_is_not_named_among_prerequisites(self):
        missions = [build_mission("secret", claims=("v", "u")), build_mission("heist", prerequisites=["secret"])]
        rows = map_rows_by_first_cell(self.build_pages(missions=missions)[0]["missions"])
        self.assertEqual(rows["heist"][3], self.labels["mission_unconfirmed"])

    def test_hidden_closing_mission_is_not_named(self):
        missions = [
            build_mission("finale", claims=("v", "u")),
            build_mission("rum", type="optional", missable=True, closes_when="finale"),
        ]
        rows = map_rows_by_first_cell(self.build_pages(missions=missions)[0]["missions"])
        self.assertEqual(rows["rum"][-1], self.labels["closes_unknown"])

    def test_mission_on_a_disputed_claim_is_marked(self):
        rows = map_rows_by_first_cell(self.build_pages(missions=[build_mission("m", claims=("v", "d"))])[0]["missions"])
        self.assertIn(f"m {self.labels['caveat_mark']}", rows)

    def test_hidden_chapter_heading_shows_only_its_number(self):
        chapters = [build_chapter("ch1", 1, claims=("u",), point_of_no_return="trap"), build_chapter("ch2", 2)]
        pages, _ = self.build_pages(chapters, [build_mission("trap")])
        self.assertIn("## " + self.labels["chapter_number"].format(number=1), pages["missions"])
        self.assertNotIn(self.labels["point_of_no_return"].format(mission="trap"), pages["missions"])

    def test_endings_page_opens_with_the_spoiler_warning_and_lists_requirements(self):
        pages, _ = self.build_pages(endings=[build_ending("best")])
        page_lines = pages["endings"].splitlines()
        self.assertEqual(page_lines[2], self.labels["endings_warning"])
        self.assertIn("- Выстрелить.", page_lines)
        self.assertIn("Свобода.", page_lines)

    def test_chapters_are_counted_in_the_coverage_report_but_get_no_page(self):
        pages, report = self.build_pages(missions=[build_mission("m")])
        self.assertEqual(list(pages), ["missions"])
        self.assertIn(f"| {self.labels['chapters_title']} | 2 | 0 | 0 |", report)

    def test_every_story_vocabulary_value_has_a_label_in_both_languages(self):
        vocabularies = {
            "mission_types": story_reference.MISSION_TYPES,
            "heroes": story_reference.PLAYABLE_HEROES,
            "closing_events": story_reference.CLOSING_EVENTS,
        }
        for lang, labels in manual_labels.REFERENCE_LABELS.items():
            for group, values in vocabularies.items():
                self.assertEqual(sorted(labels[group]), sorted(values), f"{lang} {group}")



if __name__ == "__main__":
    unittest.main()
