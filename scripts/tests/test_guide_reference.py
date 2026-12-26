import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import build_manual  # noqa: E402
import datamodel  # noqa: E402
import guide_reference  # noqa: E402
import manual_guide_page  # noqa: E402
import manual_labels  # noqa: E402
import manual_reference_pages  # noqa: E402
from test_datamodel import DataDirectory, build_claim, build_reference_claims, collect_validation_errors  # noqa: E402
from test_location_reference import build_anchor, build_location, build_places  # noqa: E402
from test_story_reference import build_mission, build_story_chapters  # noqa: E402


def build_step(number, claims=("v",), **extra):
    return {"n": number, "ru": f"Шаг {number}.", "en": f"Step {number}.", "claims": list(claims), **extra}


def build_line(claims=("v",), **extra):
    return {"ru": "Так.", "en": "Like this.", "claims": list(claims), **extra}


def build_guide(guide_id, **extra):
    record = {
        "id": guide_id,
        "topic": "topic",
        "title": {"ru": "Сделать дело", "en": "Do the job"},
        "steps": [build_step(1)],
        "mark": {"fact": "v"},
        "spoiler": 1,
        "chapter_min": 1,
    }
    record.update(extra)
    return record


def build_guide_records():
    """The records a guide may point at: two missions of chapter 1 and one place with a point on the map."""
    return {
        "chapters": build_story_chapters(),
        "missions": [build_mission("gone-fishing"), build_mission("clear-skies")],
        "regions": build_places(),
        "anchors": [build_anchor()],
        "locations": [build_location("house")],
    }


def collect_guide_errors(*guides, claims=None):
    claims = claims or [build_claim("v"), build_claim("w")]
    return collect_validation_errors(claims, guides=guides, **build_guide_records())


class GuideLines(unittest.TestCase):
    def test_guide_with_every_line_passes(self):
        guide = build_guide(
            "full",
            steps=[build_step(2), build_step(1, claims=["v", "w"])],
            reward=build_line(),
            why=build_line(),
            where=build_line(location="house"),
            when=build_line(before="clear-skies"),
            if_missed=build_line(),
            tip=build_line(),
            covers={"facts": ["v", "w"], "missions": ["gone-fishing"]},
        )
        self.assertEqual(collect_guide_errors(guide), [])

    def test_guide_done_inside_a_mission_names_it_and_not_a_deadline_too(self):
        inside = build_guide("g", when=build_line(during="clear-skies"))
        self.assertEqual(collect_guide_errors(inside), [])
        both = build_guide("g", when=build_line(during="clear-skies", before="gone-fishing"))
        self.assertIn("when names both during and before", " ".join(collect_guide_errors(both)))
        opened = build_guide("g", when=build_line(after="clear-skies", before="gone-fishing"))
        self.assertEqual(collect_guide_errors(opened), [])
        unknown = build_guide("g", when=build_line(during="no-such-mission"))
        self.assertIn("no-such-mission", " ".join(collect_guide_errors(unknown)))

    def test_guide_with_steps_and_a_mark_only_passes(self):
        self.assertEqual(collect_guide_errors(build_guide("bare")), [])

    def test_data_without_a_guides_folder_is_sound(self):
        with DataDirectory([build_claim("v")]) as root:
            self.assertFalse((root / "guides").exists())
            dataset = datamodel.load_dataset(root)
        self.assertEqual((dataset.guides, datamodel.validate_dataset(dataset)), ({}, []))

    def test_title_needs_both_languages(self):
        for title in ({"en": "Do the job"}, "Do the job", None):
            with self.subTest(title=title):
                errors = collect_guide_errors(build_guide("g", title=title))
                self.assertEqual(errors, ["guide g: needs title.ru and title.en"])

    def test_every_line_needs_both_languages(self):
        guide = build_guide("g", steps=[build_step(1, ru="")], tip={"ru": "Так.", "claims": ["v"]})
        errors = collect_guide_errors(guide)
        self.assertEqual(errors, ["guide g: step 1 needs a text in ru and en", "guide g: tip needs a text in ru and en"])

    def test_every_line_needs_its_claims(self):
        errors = collect_guide_errors(build_guide("g", steps=[build_step(1, claims=[])], why={"ru": "Так.", "en": "So."}))
        self.assertEqual(errors, ["guide g: step 1 needs a list of claims", "guide g: why needs a list of claims"])

    def test_line_must_hold_keys(self):
        errors = collect_guide_errors(build_guide("g", tip=None, steps=["Иди."]))
        self.assertEqual(errors, [
            "guide g: step must hold ru, en, claims",
            "guide g: tip must hold ru, en, claims",
        ])

    def test_line_claim_must_be_known(self):
        errors = collect_guide_errors(build_guide("g", where=build_line(claims=["ghost"])))
        self.assertIn("guide g: where names unknown claim 'ghost'", errors)

    def test_line_claim_must_reach_the_player(self):
        guide = build_guide("g", steps=[build_step(1), build_step(2, claims=["d"]), build_step(3, claims=["u"])])
        errors = collect_guide_errors(guide, claims=build_reference_claims())
        self.assertEqual(errors, ["guide g: step 3 rests on claim 'u', which is unverified"])

    def test_mistyped_key_is_reported_at_every_level(self):
        guide = build_guide(
            "g",
            if_mised=build_line(),
            steps=[build_step(1, note="x")],
            tip=build_line(location="house"),
            where=build_line(befor="clear-skies"),
            mark={"fact": "v", "trophy": "t"},
            covers={"fact": ["v"]},
        )
        errors = collect_guide_errors(guide)
        self.assertEqual(errors, [
            "guide g: unknown key 'if_mised' in the guide",
            "guide g: unknown key 'note' in step 1",
            "guide g: unknown key 'befor' in where",
            "guide g: unknown key 'location' in tip",
            "guide g: unknown key 'trophy' in mark",
            "guide g: unknown key 'fact' in covers",
        ])

    def test_russian_amount_in_a_line_is_checked(self):
        guide = build_guide("g", steps=[build_step(1, ru="Продайте за $3400.")], reward=build_line(ru="$3 400"))
        errors = collect_guide_errors(guide)
        self.assertEqual(errors, [
            "guide g: Russian amount '$3 400' needs no-break spaces between thousands",
            "guide g: Russian amount '$3400' needs no-break spaces between thousands",
        ])


class GuideSteps(unittest.TestCase):
    def test_guide_needs_a_step(self):
        self.assertEqual(collect_guide_errors(build_guide("g", steps=[])), ["guide g: needs at least one step"])

    def test_first_and_last_step_numbers_pass(self):
        self.assertEqual(collect_guide_errors(build_guide("g", steps=[build_step(1), build_step(30)])), [])

    def test_step_number_outside_the_range_or_not_whole_is_rejected(self):
        for number in (0, 31, True, "1", 1.0, None):
            with self.subTest(number=number):
                errors = collect_guide_errors(build_guide("g", steps=[build_step(number)]))
                self.assertEqual(errors, [f"guide g: step n must be a whole number 1..30, not {number!r}"])

    def test_two_steps_may_not_share_a_number(self):
        errors = collect_guide_errors(build_guide("g", steps=[build_step(1), build_step(2), build_step(1)]))
        self.assertEqual(errors, ["guide g: step n 1 is used 2 times"])


class GuideLinks(unittest.TestCase):
    def test_topic_must_be_known(self):
        self.assertEqual(collect_guide_errors(build_guide("g", topic="nowhere")), ["guide g: unknown topic 'nowhere'"])

    def test_topic_may_not_take_the_page_name(self):
        errors = collect_validation_errors([build_claim("v")], topic_id="guides")
        self.assertIn("topic guides: topic id 'guides' is taken by a built manual page", errors)

    def test_location_must_be_known(self):
        errors = collect_guide_errors(build_guide("g", where=build_line(location="atlantis")))
        self.assertEqual(errors, ["guide g: where.location names unknown 'atlantis'"])

    def test_deadline_must_be_a_known_mission(self):
        errors = collect_guide_errors(build_guide("g", when=build_line(before="house")))
        self.assertEqual(errors, ["guide g: when.before names unknown 'house'"])

    def test_mark_names_exactly_one_record(self):
        for mark in (None, {}, {"fact": "v", "mission": "gone-fishing"}, {"fact": ["v"]}, "v"):
            with self.subTest(mark=mark):
                errors = collect_guide_errors(build_guide("g", mark=mark))
                self.assertEqual(errors, ["guide g: mark must name exactly one fact or mission"])

    def test_marked_fact_or_mission_must_be_known(self):
        fact_errors = collect_guide_errors(build_guide("g", mark={"fact": "gone-fishing"}))
        mission_errors = collect_guide_errors(build_guide("g", mark={"mission": "v"}))
        self.assertEqual(fact_errors, ["guide g: mark.fact names unknown 'gone-fishing'"])
        self.assertEqual(mission_errors, ["guide g: mark.mission names unknown 'v'"])

    def test_covered_facts_and_missions_must_be_known(self):
        errors = collect_guide_errors(build_guide("g", covers={"facts": ["ghost"], "missions": ["v"]}))
        self.assertEqual(errors, [
            "guide g: covers.facts names unknown 'ghost'",
            "guide g: covers.missions names unknown 'v'",
        ])

    def test_covers_holds_lists_of_ids(self):
        list_errors = collect_guide_errors(build_guide("g", covers={"facts": "v"}))
        mapping_errors = collect_guide_errors(build_guide("g", covers=["v"]))
        self.assertEqual(list_errors, ["guide g: covers.facts must be a list of ids"])
        self.assertEqual(mapping_errors, ["guide g: covers must hold lists facts and missions"])

    def test_two_guides_may_not_share_a_mark(self):
        errors = collect_guide_errors(build_guide("a"), build_guide("b"))
        self.assertEqual(errors, ["guide b: 'v' of facts is already in guide a"])

    def test_two_guides_may_not_cover_one_record(self):
        errors = collect_guide_errors(
            build_guide("a", covers={"missions": ["gone-fishing"]}),
            build_guide("b", mark={"fact": "w"}, covers={"facts": ["v"], "missions": ["gone-fishing"]}),
        )
        self.assertEqual(errors, [
            "guide b: 'v' of facts is already in guide a",
            "guide b: 'gone-fishing' of missions is already in guide a",
        ])

    def test_guide_may_repeat_its_mark_in_covers(self):
        self.assertEqual(collect_guide_errors(build_guide("g", covers={"facts": ["v"]})), [])


class GuideSpoilers(unittest.TestCase):
    def test_guide_states_its_own_level_and_chapter(self):
        guide = build_guide("g")
        del guide["spoiler"], guide["chapter_min"]
        errors = collect_guide_errors(guide)
        self.assertEqual(errors, ["guide g: spoiler must be 0..3", "guide g: chapter_min must be a number"])

    def test_level_may_not_be_below_the_claims_of_any_line(self):
        claims = [build_claim("v"), build_claim("late", spoiler=2)]
        errors = collect_guide_errors(build_guide("g", if_missed=build_line(claims=["late"])), claims=claims)
        self.assertEqual(errors, ["guide g: spoiler 1 is below spoiler 2 of its claims"])

    def test_guide_opens_no_earlier_than_its_latest_claim(self):
        claims = [build_claim("v"), build_claim("late", spoiler=2, chapter_min=2)]
        steps = [build_step(1), build_step(2, claims=["late"])]
        early = collect_guide_errors(build_guide("g", steps=steps, spoiler=2), claims=claims)
        in_time = collect_guide_errors(build_guide("g", steps=steps, spoiler=2, chapter_min=2), claims=claims)
        self.assertEqual(early, ["guide g: chapter 1 is before chapter 2 of its claims"])
        self.assertEqual(in_time, [])

    def test_chapter_of_its_own_follows_the_rule_of_facts_and_tips(self):
        before_topic = collect_guide_errors(build_guide("g", chapter_min=0))
        open_level = collect_guide_errors(build_guide("g", chapter_min=2))
        self.assertIn("guide g: chapter_min 0 is before chapter 1 of its topic", before_topic)
        self.assertEqual(open_level, ["guide g: chapter_min above its topic's needs spoiler 2 or more"])

    def collect_naming_errors(self, guide, **mission_fields):
        title = {"ru": "Late Job", "en": "Late Job"}
        late_job = build_mission("late-job", chapter="ch2", title=title, spoiler=2, chapter_min=2, **mission_fields)
        return collect_validation_errors(
            [build_claim("v")], guides=[guide], chapters=build_story_chapters(), missions=[late_job]
        )

    def test_title_step_or_line_may_not_name_a_later_mission(self):
        expected = ["guide g: names mission late-job of chapter 2, so it needs chapter_min 2"]
        naming_guides = {
            "title": build_guide("g", title={"ru": "Успеть до Late Job", "en": "Beat it"}),
            "step": build_guide("g", steps=[build_step(1), build_step(2, en="Start Late Job.")]),
            "line": build_guide("g", when=build_line(ru="До Late Job.")),
        }
        for place, guide in naming_guides.items():
            with self.subTest(place=place):
                self.assertEqual(self.collect_naming_errors(guide), expected)

    def test_common_title_counts_only_next_to_its_kind_word(self):
        alone = build_guide("g", when=build_line(en="Before Late Job."))
        named = build_guide("g", when=build_line(en="Before the Late Job mission."))
        self.assertEqual(self.collect_naming_errors(alone, title_is_common=True), [])
        self.assertEqual(len(self.collect_naming_errors(named, title_is_common=True)), 1)


class GuidePage(unittest.TestCase):
    labels = manual_labels.REFERENCE_LABELS["ru"]

    def build_manual_parts(self, *guides, is_sound=True, **records):
        with DataDirectory(build_reference_claims(), guides=guides, **{**build_guide_records(), **records}) as root:
            dataset = datamodel.load_dataset(root)
        if is_sound:
            self.assertEqual(datamodel.validate_dataset(dataset), [])
        pages = dict(manual_reference_pages.render_reference_pages(dataset, "ru"))
        return pages["guides"], build_manual.render_coverage(dataset)

    def test_card_shows_its_lines_around_the_steps_in_file_order(self):
        guide = build_guide(
            "g",
            steps=[build_step(5), build_step(2)],
            tip=build_line(ru="Совет."),
            reward=build_line(ru="Байк."),
            where=build_line(ru="У дома.", location="house"),
            when=build_line(ru="В главе 1.", before="clear-skies"),
        )
        page, _ = self.build_manual_parts(guide)
        card = page.split("## Тема\n")[1]
        self.assertEqual([line for line in card.splitlines() if line][:-1], [
            "### Сделать дело",
            "- Награда: Байк.",
            "1. Шаг 5.",
            "2. Шаг 2.",
            "- Где: У дома. Точка на карте: house.",
            "- Когда успеть: В главе 1. Срок: до миссии clear-skies.",
            "- Совет: Совет.",
        ])
        self.assertIn("Источники: [b1](https://b1.example.test/page)", card)

    def test_mission_a_guide_is_done_in_is_named(self):
        guide = build_guide("g", when=build_line(during="clear-skies"))
        page, _ = self.build_manual_parts(guide, missions=[build_mission("clear-skies")])
        self.assertIn(manual_labels.REFERENCE_LABELS["ru"]["guide_links"]["during"].split("{")[0], page)

    def test_hidden_mission_and_point_are_not_named(self):
        guide = build_guide("g", where=build_line(location="house"), when=build_line(before="clear-skies"))
        page, _ = self.build_manual_parts(
            guide,
            missions=[build_mission("clear-skies", claims=("u",))],
            locations=[build_location("house", claims=("u",))],
        )
        self.assertNotIn("house", page)
        self.assertNotIn("clear-skies", page)

    def test_guide_on_a_disputed_claim_is_marked_and_the_mark_explained(self):
        page, _ = self.build_manual_parts(build_guide("g", steps=[build_step(1, claims=["d"])]))
        self.assertIn(f"### Сделать дело {self.labels['caveat_mark']}", page)
        self.assertIn(self.labels["caveat_note"], page)

    def test_guide_on_an_unverified_claim_stays_off_the_page(self):
        rumour = build_guide(
            "rumour", title={"ru": "Слух", "en": "Rumour"}, steps=[build_step(1, claims=["u"])], mark={"fact": "u"}
        )
        page, report = self.build_manual_parts(build_guide("g"), rumour, is_sound=False)
        self.assertNotIn("Слух", page)
        self.assertIn("- `rumour` (guides)", report)

    def read_gaps(self, *guides):
        _, report = self.build_manual_parts(*guides)
        return report.split(f"## {manual_labels.COVERAGE_LABELS['guide_gaps']}\n\n")[1].splitlines()

    def test_coverage_names_the_questions_a_guide_leaves_open(self):
        full = build_guide("full", where=build_line(), when=build_line(), if_missed=build_line())
        partial = build_guide("partial", mark={"fact": "d"}, when=build_line())
        self.assertEqual(self.read_gaps(full, partial), ["- `partial`: где, если пропустить"])

    def test_coverage_says_when_no_guide_has_gaps(self):
        full = build_guide("full", where=build_line(), when=build_line(), if_missed=build_line())
        self.assertEqual(self.read_gaps(full), [manual_labels.COVERAGE_LABELS["no_guide_gaps"]])

    def test_every_line_and_link_has_a_label_and_a_place_on_the_card(self):
        placed = (*manual_guide_page.LINES_ABOVE_STEPS, *manual_guide_page.LINES_BELOW_STEPS)
        self.assertEqual(sorted(placed), sorted(guide_reference.OPTIONAL_LINES))
        link_keys = sorted(link.key for links in guide_reference.LINE_LINKS.values() for link in links)
        for lang, labels in manual_labels.REFERENCE_LABELS.items():
            with self.subTest(lang=lang):
                self.assertEqual(sorted(labels["guide_lines"]), sorted(guide_reference.OPTIONAL_LINES))
                self.assertEqual(sorted(labels["guide_links"]), link_keys)


if __name__ == "__main__":
    unittest.main()
