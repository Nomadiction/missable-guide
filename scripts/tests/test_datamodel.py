import contextlib
import dataclasses
import datetime as dt
import io
import sys
import tempfile
import unittest
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import build_manual  # noqa: E402
import datamodel  # noqa: E402
import game_reference  # noqa: E402
import manual_index_page  # noqa: E402
import manual_labels  # noqa: E402
import manual_markdown  # noqa: E402
import manual_reference_pages  # noqa: E402
import validate_data  # noqa: E402
from exit_codes import EXIT_INVALID_DATA  # noqa: E402
from fact_dataset import Dataset, RecordVisibility, TopicGroup  # noqa: E402


def build_source(source_id, tier="B", kind="editorial", origin=None, url=None):
    record = {
        "id": source_id,
        "name": source_id,
        "url": url or f"https://{source_id}.example.test/page",
        "tier": tier,
        "kind": kind,
        "accessed_at": "2026-12-09",
    }
    if origin:
        record["origin"] = origin
    return record


def build_claim(claim_id, status="verified", sources=("b1", "c1"), **extra):
    record = {
        "id": claim_id,
        "statement": {"ru": "Факт.", "en": "Fact."},
        "status": status,
        "confidence": "medium",
        "spoiler": 1,
        "platforms": ["ps5"],
        "patch_checked": "p1",
        "checked_at": "2026-12-09",
        "sources": [{"source": source_id, "note": "подтверждает"} for source_id in sources],
    }
    record.update(extra)
    return record


class DataDirectory:
    """Writes a small data/ tree so each test states only what it changes."""

    def __init__(
        self,
        claims,
        tips=(),
        sources=None,
        topic_id="topic",
        topic_group="story",
        topic_chapter=None,
        topic_order=1,
        topic_sections=None,
        extra_topics=(),
        **records,
    ):
        self.claims = claims
        self.topic_order = topic_order
        # Further topic files, each a whole topic record, for rules that compare topics.
        self.extra_topics = list(extra_topics)
        self.topic_id = topic_id
        self.topic_group = topic_group
        self.topic_chapter = topic_chapter
        self.topic_sections = topic_sections
        self.tips = list(tips)
        # Records keyed by their data/ folder, such as controls, chapters, regions or map_layout.
        self.reference_records = {kind: list(kind_records) for kind, kind_records in records.items()}
        if "regions" in self.reference_records:
            self.reference_records.setdefault("map_layout", build_row_layout(self.reference_records["regions"]))
        self.sources = sources or [
            build_source("a1", tier="A", kind="official"),
            build_source("notes", tier="A", kind="patch_notes"),
            build_source("notes-retold", tier="D", kind="patch_notes"),
            build_source("words", tier="A", kind="statement"),
            build_source("words-retold", tier="B", kind="statement"),
            build_source("b1"),
            build_source("c1", tier="C", kind="fan_db"),
            build_source("c2", tier="C", kind="fan_db"),
            build_source("c1-copy", tier="C", kind="fan_db", origin="c1"),
            build_source("d1", tier="D", kind="guide"),
            build_source("d2", tier="D", kind="guide"),
            build_source("d1-copy", tier="D", kind="guide", origin="d1"),
        ]

    def __enter__(self):
        self._tmp = tempfile.TemporaryDirectory()
        root = Path(self._tmp.name)
        files = {
            "sources/all.yaml": self.sources,
            "patches/all.yaml": [{"id": "p1", "title_update": "930.087.001", "released_at": "2026-12-08"}],
            "claims/topic.yaml": self._build_topic(),
            **{f"claims/{topic['id']}.yaml": topic for topic in self.extra_topics},
            "tips/all.yaml": self.tips,
            **{f"{kind}/all.yaml": records for kind, records in self.reference_records.items()},
        }
        for name, content in files.items():
            path = root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(yaml.safe_dump(content, allow_unicode=True), encoding="utf-8")
        return root

    def __exit__(self, *exc):
        self._tmp.cleanup()

    def _build_topic(self):
        """A topic_group of None leaves the key out, as in a topic file written without it; so do the others."""
        topic = {
            "id": self.topic_id,
            "title": {"ru": "Тема", "en": "Topic"},
            "spoiler": 2,
            "chapter_min": 1,
            "claims": self.claims,
        }
        if self.topic_order is not None:
            topic["order"] = self.topic_order
        if self.topic_group is not None:
            topic["group"] = self.topic_group
        if self.topic_chapter is not None:
            topic["chapter"] = self.topic_chapter
        if self.topic_sections is not None:
            topic["sections"] = self.topic_sections
        return topic


def build_topic(topic_id, order, group="story"):
    """A second topic with one verified claim, for rules that compare topics."""
    return {
        "id": topic_id,
        "title": {"ru": "Другая тема", "en": "Another topic"},
        "spoiler": 2,
        "chapter_min": 1,
        "group": group,
        "claims": [build_claim(f"{topic_id}-fact")],
        **({"order": order} if order is not None else {}),
    }


def build_row_layout(regions):
    """One map cell per place, the places of each parent side by side in one row in record order.

    A place whose direction is east or west must therefore be listed after or before its siblings, and
    neighbors next to each other, or the test passes its own map_layout.
    """
    next_column_by_parent = {}
    cells = []
    for region in regions:
        parent = region.get("parent")
        column = next_column_by_parent.get(parent, 0)
        next_column_by_parent[parent] = column + 1
        cells.append({"id": region["id"], "col": column, "row": 0})
    return cells


def collect_validation_errors(claims, **kwargs):
    with DataDirectory(claims, **kwargs) as root:
        return datamodel.validate_dataset(datamodel.load_dataset(root))


def build_control(control_id, claims=("v",), **extra):
    record = {
        "id": control_id,
        "spoiler": 0,
        "chapter_min": 0,
        "claims": list(claims),
        "scheme": "default",
        "context": "on_foot",
        "action": {"ru": "Режим Focus", "en": "Focus mode"},
        "input": "L3+R3",
    }
    record.update(extra)
    return record


def build_setting(setting_id, claims=("v",), **extra):
    record = {
        "id": setting_id,
        "spoiler": 0,
        "chapter_min": 0,
        "claims": list(claims),
        "path": ["Settings", "Controls", "Vibration"],
        "default": True,
        "recommended": False,
        "reason": {"ru": "Меньше устают руки.", "en": "Less hand fatigue."},
        "audience": "all",
    }
    record.update(extra)
    return record


def build_cheat(cheat_id, claims=("v",), **extra):
    record = {
        "id": cheat_id,
        "spoiler": 0,
        "chapter_min": 0,
        "claims": list(claims),
        "input": ["up", "up", "hold:R1"],
        "name": "Max Health",
        "effect": {"ru": "Полное здоровье.", "en": "Full health."},
        "unlock_condition": {"ru": "С начала игры.", "en": "From the start."},
        "disables_trophies": True,
        "disables_saves": False,
    }
    record.update(extra)
    return record


def collect_reference_errors(**records):
    return collect_validation_errors([build_claim("v")], **records)


class VerifiedRule(unittest.TestCase):
    def test_two_independent_sources_with_one_strong_pass(self):
        self.assertEqual(collect_validation_errors([build_claim("ok")]), [])

    def test_single_source_is_rejected(self):
        errors = collect_validation_errors([build_claim("one", sources=("b1",))])
        self.assertTrue(any("two independent sources" in error for error in errors))

    def test_two_pages_of_one_origin_count_as_one_source(self):
        errors = collect_validation_errors([build_claim("retold", sources=("d1", "d1-copy"))])
        self.assertTrue(any("two independent sources" in error for error in errors))

    def test_two_pages_of_one_site_without_origin_count_as_one_source(self):
        sources = [
            build_source("b1", url="https://www.site.test/one"),
            build_source("b2", url="https://site.test/two"),
        ]
        errors = collect_validation_errors([build_claim("same-site", sources=("b1", "b2"))], sources=sources)
        self.assertTrue(any("two independent sources" in error for error in errors))

    def test_a_source_linking_two_groups_merges_them_into_one(self):
        # a names z as its origin, b shares a site with z, so all three retell one source.
        sources = [
            build_source("a", origin="z", url="https://other.test/a"),
            build_source("b", url="https://site.test/b"),
            build_source("z", url="https://site.test/z"),
        ]
        errors = collect_validation_errors([build_claim("linked", sources=("a", "b", "z"))], sources=sources)
        self.assertTrue(any("two independent sources" in error for error in errors))

    def test_spoiler_written_as_true_is_reported_for_a_claim(self):
        self.assertIn("claim v: spoiler must be 0..3", collect_validation_errors([build_claim("v", spoiler=True)]))

    def test_source_url_that_is_not_text_is_reported_not_crashed_on(self):
        sources = [build_source("b1", url=123), build_source("c1")]
        self.assertIn("source b1: url must start with https://", collect_validation_errors([build_claim("v")], sources=sources))

    def test_source_url_needs_a_scheme(self):
        sources = [build_source("b1", url="site.test/one"), build_source("c1")]
        self.assertIn("source b1: url must start with https://", collect_validation_errors([build_claim("v")], sources=sources))

    def test_pages_of_two_sites_without_origin_are_independent(self):
        sources = [build_source("b1", url="https://one.test/page"), build_source("b2", url="https://two.test/page")]
        self.assertEqual(collect_validation_errors([build_claim("two-sites", sources=("b1", "b2"))], sources=sources), [])

    def test_only_weak_tiers_are_rejected(self):
        errors = collect_validation_errors([build_claim("weak", sources=("d1", "d2"))])
        self.assertTrue(any("tier A or B" in error for error in errors))

    def test_three_independent_sources_with_two_fan_dbs_pass_at_low_confidence(self):
        self.assertEqual(collect_validation_errors([build_claim("fan", sources=("c1", "c2", "d1"), confidence="low")]), [])

    def test_fan_db_backing_is_rejected_above_low_confidence(self):
        errors = collect_validation_errors([build_claim("fan", sources=("c1", "c2", "d1"), confidence="medium")])
        self.assertTrue(any("must have confidence low" in error for error in errors))

    def test_two_fan_dbs_without_a_third_source_are_rejected(self):
        errors = collect_validation_errors([build_claim("fan", sources=("c1", "c2"), confidence="low")])
        self.assertTrue(any("three independent sources" in error for error in errors))

    def test_one_fan_db_with_two_guides_is_rejected(self):
        errors = collect_validation_errors([build_claim("fan", sources=("c1", "d1", "d2"), confidence="low")])
        self.assertTrue(any("two of them tier C" in error for error in errors))

    def test_two_fan_db_pages_of_one_origin_count_as_one_fan_db(self):
        errors = collect_validation_errors([build_claim("fan", sources=("c1", "c1-copy", "d1", "d2"), confidence="low")])
        self.assertTrue(any("two of them tier C" in error for error in errors))

    def test_rockstar_patch_notes_alone_pass(self):
        self.assertEqual(collect_validation_errors([build_claim("patch", sources=("notes",))]), [])

    def test_other_rockstar_page_alone_is_rejected(self):
        errors = collect_validation_errors([build_claim("support", sources=("a1",))])
        self.assertTrue(any("two independent sources" in error for error in errors))

    def test_patch_notes_below_tier_a_alone_are_rejected(self):
        errors = collect_validation_errors([build_claim("retold", sources=("notes-retold",))])
        self.assertTrue(any("two independent sources" in error for error in errors))

    def test_rockstar_words_alone_pass_when_the_claim_names_rockstar(self):
        statement = {"ru": "По словам Rockstar, факт.", "en": "Per Rockstar, a fact."}
        self.assertEqual(collect_validation_errors([build_claim("words", sources=("words",), statement=statement)]), [])

    def test_rockstar_words_alone_without_naming_rockstar_are_rejected(self):
        errors = collect_validation_errors([build_claim("words", sources=("words",))])
        self.assertIn("claim words: verified on Rockstar's words alone must name Rockstar", errors)

    def test_rockstar_words_named_in_one_language_only_are_rejected(self):
        statement = {"ru": "По словам Rockstar, факт.", "en": "A fact."}
        errors = collect_validation_errors([build_claim("words", sources=("words",), statement=statement)])
        self.assertIn("claim words: verified on Rockstar's words alone must name Rockstar", errors)

    def test_rockstar_words_below_tier_a_alone_are_rejected(self):
        statement = {"ru": "По словам Rockstar, факт.", "en": "Per Rockstar, a fact."}
        errors = collect_validation_errors([build_claim("retold", sources=("words-retold",), statement=statement)])
        self.assertTrue(any("two independent sources" in error for error in errors))

    def test_high_confidence_needs_tier_a(self):
        self.assertTrue(collect_validation_errors([build_claim("high", confidence="high")]))
        self.assertEqual(collect_validation_errors([build_claim("high", confidence="high", sources=("a1", "b1"))]), [])


class RussianAmounts(unittest.TestCase):
    def test_russian_amount_needs_no_break_spaces_between_thousands(self):
        statement = {"ru": "Стоит $15000.", "en": "Costs $15,000."}
        variant = {"statement": {"ru": "Стоит $1,000.", "en": "Costs $1,000."}, "sources": [{"source": "d1", "note": "x"}]}
        claim = build_claim("price", status="disputed", statement=statement, variants=[variant])
        errors = [error for error in collect_validation_errors([claim]) if "Russian amount" in error]
        self.assertEqual(
            errors,
            [
                "claim price: Russian amount '$15000' needs no-break spaces between thousands",
                "claim price: Russian amount '$1,000' needs no-break spaces between thousands",
            ],
        )

    def test_russian_amount_split_by_plain_spaces_is_rejected(self):
        statement = {"ru": "Стоит $15 000.", "en": "Costs $15,000."}
        errors = collect_validation_errors([build_claim("price", statement=statement)])
        self.assertIn("claim price: Russian amount '$15 000' needs no-break spaces between thousands", errors)

    def test_russian_amount_in_a_tip_is_checked_too(self):
        tip = {"id": "t", "topic": "topic", "priority": 1, "advice": {"ru": "Копите $5000.", "en": "Save $5,000."}}
        errors = collect_validation_errors([build_claim("v")], tips=[{**tip, "based_on": ["v"]}])
        self.assertIn("tip t: Russian amount '$5000' needs no-break spaces between thousands", errors)

    def test_grouped_russian_amount_and_short_amount_pass(self):
        statement = {"ru": "Стоит $15\u00a0000, вход $500, $1,5 млн за всё.", "en": "Costs $15,000, entry $500."}
        self.assertEqual(collect_validation_errors([build_claim("price", statement=statement)]), [])


class VariantRule(unittest.TestCase):
    def test_disputed_needs_a_variant_with_a_source(self):
        self.assertTrue(collect_validation_errors([build_claim("d", status="disputed")]))
        variant = {"statement": {"ru": "Иначе.", "en": "Otherwise."}, "sources": [{"source": "d1", "note": "пишет иначе"}]}
        self.assertEqual(collect_validation_errors([build_claim("d", status="disputed", variants=[variant])]), [])

    def test_unverified_needs_no_variant(self):
        self.assertEqual(collect_validation_errors([build_claim("u", status="unverified")]), [])

    def test_unverified_variant_with_unknown_source_is_reported(self):
        variant = {"statement": {"ru": "Иначе.", "en": "Otherwise."}, "sources": [{"source": "nope", "note": "иначе"}]}
        errors = collect_validation_errors([build_claim("u", status="unverified", variants=[variant])])
        self.assertIn("variant 1: unknown source 'nope'", " ".join(errors))


class References(unittest.TestCase):
    def test_unknown_source_and_patch_are_reported(self):
        errors = collect_validation_errors([build_claim("bad", sources=("nope", "b1"), patch_checked="p9")])
        self.assertTrue(any("unknown source" in error for error in errors))
        self.assertTrue(any("unknown patch" in error for error in errors))

    def test_tip_spoiler_may_be_below_its_topic_but_not_below_its_claims(self):
        def build_tip(spoiler):
            advice = {"ru": "Да.", "en": "Yes."}
            return {"id": "t", "topic": "topic", "priority": 1, "advice": advice, "based_on": ["v"], "spoiler": spoiler}

        self.assertEqual(collect_validation_errors([build_claim("v")], tips=[build_tip(1)]), [])
        errors = collect_validation_errors([build_claim("v")], tips=[build_tip(0)])
        self.assertIn("tip t: spoiler 0 is below spoiler 1 of its claims", errors)
        self.assertIn("tip t: spoiler must be 0..3", collect_validation_errors([build_claim("v")], tips=[build_tip(4)]))
        self.assertIn("tip t: spoiler must be 0..3", collect_validation_errors([build_claim("v")], tips=[build_tip(True)]))

    def test_tip_spoiler_is_held_to_its_highest_claim(self):
        advice = {"ru": "Да.", "en": "Yes."}
        claims = [build_claim("v", spoiler=1), build_claim("w", spoiler=3)]
        tip = {"id": "t", "topic": "topic", "priority": 1, "advice": advice, "based_on": ["v", "w"], "spoiler": 2}
        self.assertIn("tip t: spoiler 2 is below spoiler 3 of its claims", collect_validation_errors(claims, tips=[tip]))

    def test_tip_without_its_own_spoiler_takes_the_topic_level_under_the_same_rule(self):
        advice = {"ru": "Да.", "en": "Yes."}
        tip = {"id": "t", "topic": "topic", "priority": 1, "advice": advice, "based_on": ["w"]}
        # The test topic sits at level 2.
        self.assertEqual(collect_validation_errors([build_claim("w", spoiler=2)], tips=[tip]), [])
        errors = collect_validation_errors([build_claim("w", spoiler=3)], tips=[tip])
        self.assertIn("tip t: spoiler 2 is below spoiler 3 of its claims", errors)

    def test_patch_name_is_text_and_its_notes_are_a_web_address(self):
        patch = {"id": "p1", "title_update": 1.1, "released_at": "2026-11-23", "notes_url": "support.rockstargames.com/x"}
        errors = collect_validation_errors([build_claim("v")], patches=[patch])
        self.assertIn("patch p1: title_update must be quoted text", errors)
        self.assertIn("patch p1: notes_url must start with https://", errors)

    def test_date_with_a_time_of_day_or_in_compact_form_is_rejected(self):
        for checked_at in (dt.datetime(2026, 12, 8, 10, 0), "20261208", "2026-12-08T10:00:00"):
            with self.subTest(checked_at=checked_at):
                errors = collect_validation_errors([build_claim("v", checked_at=checked_at)])
                self.assertIn("claim v: checked_at must be a date", errors)

    def test_patch_needs_title_update_or_console_build(self):
        build_only = [{"id": "p1", "console_build": "PS5 01.002.002", "released_at": "2026-11-23"}]
        nameless = [{"id": "p1", "released_at": "2026-11-23"}]
        self.assertEqual(collect_validation_errors([build_claim("v")], patches=build_only), [])
        errors = collect_validation_errors([build_claim("v")], patches=nameless)
        self.assertIn("patch p1: needs title_update or console_build", errors)

    def test_manual_names_a_patch_without_title_update_by_console_build(self):
        patches = {"p1": {"id": "p1", "console_build": "PS5 01.002.002", "released_at": "2026-11-23"}}
        line = manual_markdown.render_patch_line([build_claim("v")], patches, "en")[0]
        self.assertIn("Checked on patch: PS5 01.002.002.", line)

    def test_claim_missable_is_true_or_false(self):
        self.assertEqual(collect_validation_errors([build_claim("v", missable=True)]), [])
        errors = collect_validation_errors([build_claim("v", missable="yes")])
        self.assertIn("claim v: missable must be true or false", errors)

    def test_statement_needs_both_languages(self):
        errors = collect_validation_errors([build_claim("ru-only", statement={"ru": "Только так."})])
        self.assertTrue(any("statement.ru and statement.en" in error for error in errors))


class ReferenceRecords(unittest.TestCase):
    def test_sound_records_pass(self):
        errors = collect_reference_errors(
            controls=[build_control("focus")], settings=[build_setting("vibration")], cheats=[build_cheat("health")]
        )
        self.assertEqual(errors, [])

    def test_unknown_scheme_and_context_are_rejected(self):
        errors = collect_reference_errors(controls=[build_control("bad", scheme="modern", context="swimming-pool")])
        self.assertTrue(any("scheme must be one of" in error for error in errors))
        self.assertTrue(any("context must be one of" in error for error in errors))

    def test_contexts_follow_the_screens_of_the_game(self):
        screens = ("general", "bicycle", "swimming", "parachute")
        controls = [build_control(screen, context=screen) for screen in screens]
        self.assertEqual(collect_reference_errors(controls=controls), [])
        for gone in ("bike", "boat", "phone", "menu"):
            with self.subTest(context=gone):
                errors = collect_reference_errors(controls=[build_control(gone, context=gone)])
                self.assertTrue(any("context must be one of" in error for error in errors))

    def test_button_outside_the_dualsense_vocabulary_is_rejected(self):
        errors = collect_reference_errors(controls=[build_control("typo", input="L3+R4")])
        self.assertTrue(any("unknown button 'R4'" in error for error in errors))

    def test_empty_part_of_a_combination_is_rejected(self):
        errors = collect_reference_errors(controls=[build_control("dangling", input="L3+")])
        self.assertTrue(any("unknown button ''" in error for error in errors))

    def test_stick_tilt_and_double_tap_are_accepted(self):
        controls = [build_control("walk", input="left_stick"), build_control("exit", input="double:triangle")]
        self.assertEqual(collect_reference_errors(controls=controls), [])

    def test_press_takes_one_mode_at_most(self):
        for press in ("hold:double:R3", "triple:R3"):
            with self.subTest(press=press):
                errors = collect_reference_errors(controls=[build_control("bad", input=press)])
                self.assertTrue(any("unknown button" in error for error in errors))

    def test_press_splits_into_mode_and_buttons(self):
        self.assertEqual(game_reference.parse_press("hold:L3+R3"), ("hold:", ["L3", "R3"]))
        self.assertEqual(game_reference.parse_press("double:triangle"), ("double:", ["triangle"]))
        self.assertEqual(game_reference.parse_press("up"), ("", ["up"]))

    def test_cheat_sequence_checks_every_press(self):
        errors = collect_reference_errors(cheats=[build_cheat("typo", input=["up", "hold:square", "upp"])])
        self.assertTrue(any("unknown button 'upp'" in error for error in errors))

    def test_cheat_needs_a_non_empty_sequence(self):
        errors = collect_reference_errors(cheats=[build_cheat("empty", input=[])])
        self.assertTrue(any("input must be a non-empty list" in error for error in errors))

    def test_unknown_claim_reference_is_rejected(self):
        errors = collect_reference_errors(controls=[build_control("orphan", claims=("v", "missing"))])
        self.assertTrue(any("unknown claim 'missing'" in error for error in errors))

    def test_record_without_claims_is_rejected(self):
        errors = collect_reference_errors(settings=[build_setting("opinion", claims=())])
        self.assertTrue(any("needs claims" in error for error in errors))

    def test_cheat_must_state_whether_it_disables_trophies_and_saves(self):
        cheat = build_cheat("silent", disables_saves="maybe")
        del cheat["disables_trophies"]
        errors = collect_reference_errors(cheats=[cheat])
        self.assertTrue(any("disables_trophies must be true or false" in error for error in errors))
        self.assertTrue(any("disables_saves must be true or false" in error for error in errors))

    def test_cheat_needs_its_name(self):
        nameless = build_cheat("nameless")
        del nameless["name"]
        errors = collect_reference_errors(cheats=[nameless, build_cheat("blank", name=" ")])
        self.assertEqual(sum("needs name" in error for error in errors), 2)

    def test_recommendation_needs_a_reason_in_both_languages(self):
        errors = collect_reference_errors(settings=[build_setting("why", reason={"ru": "Так лучше."})])
        self.assertTrue(any("needs reason.ru and reason.en" in error for error in errors))

    def test_setting_needs_a_default_and_a_known_audience(self):
        setting = build_setting("vague", audience="pros")
        del setting["default"]
        errors = collect_reference_errors(settings=[setting])
        self.assertTrue(any("missing default" in error for error in errors))
        self.assertTrue(any("audience must be one of" in error for error in errors))

    def test_topic_cannot_take_the_name_of_a_reference_page(self):
        errors = collect_validation_errors([build_claim("v")], topic_id="cheats")
        self.assertIn("topic cheats: topic id 'cheats' is taken by a built manual page", errors)

    def test_topic_cannot_take_the_name_of_the_contents_page(self):
        errors = collect_validation_errors([build_claim("v")], topic_id="index")
        self.assertIn("topic index: topic id 'index' is taken by a built manual page", errors)

    def test_topic_without_a_group_is_rejected(self):
        errors = collect_validation_errors([build_claim("v")], topic_group=None)
        self.assertIn(f"topic topic: group must be one of {datamodel.TOPIC_GROUPS}", errors)

    def test_topic_with_a_group_outside_the_list_is_rejected(self):
        errors = collect_validation_errors([build_claim("v")], topic_group="misc")
        self.assertIn(f"topic topic: group must be one of {datamodel.TOPIC_GROUPS}", errors)

    def test_topic_without_an_order_is_rejected(self):
        errors = collect_validation_errors([build_claim("v")], topic_order=None)
        self.assertIn("topic topic: order must be a positive whole number", errors)

    def test_topic_order_below_one_or_written_as_text_or_a_list_is_rejected(self):
        for order in (0, -1, "1", [1]):
            with self.subTest(order=order):
                errors = collect_validation_errors([build_claim("v")], topic_order=order)
                self.assertIn("topic topic: order must be a positive whole number", errors)

    def test_two_topics_without_an_order_get_no_shared_order_problem(self):
        errors = collect_validation_errors([build_claim("v")], topic_order=None, extra_topics=[build_topic("b", None)])
        self.assertFalse(any("is taken by" in error for error in errors))

    def test_two_topics_of_one_group_cannot_share_an_order(self):
        errors = collect_validation_errors([build_claim("v")], extra_topics=[build_topic("another", order=1)])
        self.assertIn("topic topic: order 1 is taken by 'another' in group story", errors)

    def test_topics_of_other_groups_may_share_an_order(self):
        other = build_topic("another", order=1, group="money")
        self.assertEqual(collect_validation_errors([build_claim("v")], extra_topics=[other]), [])

    def test_topics_are_listed_by_their_order_and_not_by_file_name(self):
        with DataDirectory([build_claim("v")], topic_order=2, extra_topics=[build_topic("zeta", order=1)]) as root:
            dataset = datamodel.load_dataset(root)
        self.assertEqual(list(dataset.topics), ["zeta", "topic"])

    def test_every_group_of_the_reference_screen_is_accepted(self):
        for group in TopicGroup:
            with self.subTest(group=group):
                errors = collect_validation_errors([build_claim("v")], topic_group=group.value)
                self.assertEqual(errors, [])

    def test_spoiler_and_chapter_are_checked_like_a_topic(self):
        errors = collect_reference_errors(controls=[build_control("leak", spoiler=5, chapter_min="two")])
        self.assertTrue(any("control leak: spoiler must be 0..3" in error for error in errors))
        self.assertTrue(any("control leak: chapter_min must be a number" in error for error in errors))

    def test_chapter_min_cannot_be_a_yes_or_no(self):
        errors = collect_reference_errors(controls=[build_control("flag", chapter_min=True)])
        self.assertTrue(any("control flag: chapter_min must be a number" in error for error in errors))


class Loading(unittest.TestCase):
    def test_every_record_field_of_the_dataset_is_read_from_a_folder(self):
        record_fields = {field.name for field in dataclasses.fields(Dataset)} - {"claims", "errors"}
        self.assertEqual({field_name for field_name, _, _ in datamodel.RECORD_FOLDERS}, record_fields)

    def test_missing_and_duplicate_ids_are_reported_in_load_order(self):
        sources = [build_source("b1"), build_source("b1"), build_source("c1", tier="C", kind="fan_db")]
        claims = [build_claim("ok"), build_claim("ok"), {"statement": {"ru": "Без id.", "en": "No id."}}]
        with DataDirectory(claims, sources=sources) as root:
            dataset = datamodel.load_dataset(root)
        expected = [
            "all.yaml: duplicate source id 'b1'",
            "duplicate claim id 'ok'",
            "topic 'topic': claim without id",
        ]
        self.assertEqual(dataset.errors, expected)

    def test_broken_yaml_is_reported_and_the_other_files_still_load(self):
        with DataDirectory([build_claim("ok")]) as root:
            (root / "sources" / "aa-broken.yaml").write_text("- id: broken\n  name: Bad: name\n", encoding="utf-8")
            dataset = datamodel.load_dataset(root)
        expected = "aa-broken.yaml: cannot read YAML at line 2, column 12: mapping values are not allowed here"
        self.assertEqual(dataset.errors, [expected])
        self.assertIn("b1", dataset.sources)

    def test_validation_entry_point_prints_the_broken_file_instead_of_raising(self):
        with DataDirectory([build_claim("ok")]) as root:
            (root / "tips" / "broken.yaml").write_text("- id: [unclosed\n", encoding="utf-8")
            output = io.StringIO()
            with contextlib.redirect_stdout(output):
                exit_code = validate_data.main(root)
        self.assertEqual(exit_code, EXIT_INVALID_DATA)
        self.assertIn("ERROR broken.yaml: cannot read YAML", output.getvalue())

    def test_loading_leaves_the_topic_records_unchanged(self):
        with DataDirectory([build_claim("ok")]) as root:
            dataset = datamodel.load_dataset(root)
        self.assertEqual(dataset.claims["ok"]["topic"], "topic")
        self.assertNotIn("topic", dataset.topics["topic"]["claims"][0])


class VisibilityByClaims(unittest.TestCase):
    def setUp(self):
        variant = {"statement": {"ru": "Иначе.", "en": "Otherwise."}, "sources": [{"source": "d1", "note": "иначе"}]}
        self.claims = {
            "v": build_claim("v"),
            "d": build_claim("d", status="disputed", variants=[variant]),
            "u": build_claim("u", status="unverified", sources=("d1",)),
        }

    def test_record_follows_its_weakest_claim(self):
        self.assertEqual(datamodel.classify_visibility_by_claims(["v"], self.claims), "published")
        self.assertEqual(datamodel.classify_visibility_by_claims(["v", "d"], self.claims), "caveat")
        self.assertEqual(datamodel.classify_visibility_by_claims(["v", "u"], self.claims), "hidden")

    def test_record_without_known_claims_is_hidden(self):
        self.assertEqual(datamodel.classify_visibility_by_claims([], self.claims), "hidden")
        self.assertEqual(datamodel.classify_visibility_by_claims(["missing"], self.claims), "hidden")


class ManualBuild(unittest.TestCase):
    def test_unverified_claims_stay_out_of_the_manual(self):
        claims = [
            build_claim("shown", statement={"ru": "Проверенный факт.", "en": "A verified fact."}),
            build_claim("hidden", status="unverified", sources=("d1",), statement={"ru": "Слух.", "en": "A rumour."}),
        ]
        tips = [
            {"id": "t1", "topic": "topic", "advice": {"ru": "Делай так.", "en": "Do this."}, "based_on": ["shown"]},
            {"id": "t2", "topic": "topic", "advice": {"ru": "Не проверено.", "en": "Unproven."}, "based_on": ["hidden"]},
        ]
        with DataDirectory(claims, tips=tips) as root:
            dataset = datamodel.load_dataset(root)
            self.assertEqual(datamodel.validate_dataset(dataset), [])
            page = build_manual.render_topic(dataset.topics["topic"], dataset, "ru")
            report = build_manual.render_coverage(dataset)
        self.assertIn("Проверенный факт.", page)
        self.assertIn("Делай так.", page)
        self.assertNotIn("Слух.", page)
        self.assertNotIn("Не проверено.", page)
        self.assertIn("Слух.", report)

    def test_contents_page_lists_each_topic_under_its_group_and_the_reference_pages(self):
        with DataDirectory([build_claim("v")], topic_group="money") as root:
            dataset = datamodel.load_dataset(root)
        page = manual_index_page.render_index(dataset, ["cheats"], "ru")
        money_section = page.split("## Деньги")[1].split("##")[0]
        self.assertIn("- [Тема](topic.md)", money_section)
        self.assertNotIn("## Сюжет и главы", page)
        self.assertIn("- [Чит-коды](cheats.md)", page.split("## Справочники")[1])

    def test_page_warns_at_the_level_of_its_highest_fact(self):
        claims = [build_claim("mild"), build_claim("finale", spoiler=3)]
        with DataDirectory(claims) as root:
            dataset = datamodel.load_dataset(root)
            page = build_manual.render_topic(dataset.topics["topic"], dataset, "ru")
        self.assertIn("Внимание, спойлеры уровня 3.", page)

    def test_coverage_lists_claims_checked_before_the_latest_patch(self):
        patches = [
            {"id": "p0", "title_update": "930.080.001", "released_at": "2026-11-23"},
            {"id": "p1", "title_update": "930.087.001", "released_at": "2026-12-08"},
        ]
        claims = [build_claim("fresh"), build_claim("stale", patch_checked="p0")]
        with DataDirectory(claims, patches=patches) as root:
            report = build_manual.render_coverage(datamodel.load_dataset(root))
        queue = report.split("## Очередь перепроверки после патча p1")[1].split("##")[0]
        self.assertIn("`stale` (p0)", queue)
        self.assertNotIn("`fresh`", queue)

    def test_coverage_names_the_later_id_of_two_patches_of_one_day(self):
        patches = [
            {"id": "p0", "title_update": "930.080.001", "released_at": "2026-12-08"},
            {"id": "p9", "title_update": "930.087.001", "released_at": "2026-12-08"},
        ]
        with DataDirectory([build_claim("v", patch_checked="p0")], patches=patches) as root:
            report = build_manual.render_coverage(datamodel.load_dataset(root))
        self.assertIn("## Очередь перепроверки после патча p9", report)

    def test_record_with_a_missing_claim_is_hidden(self):
        claims = {"v": build_claim("v")}
        visibility = datamodel.classify_visibility_by_claims(["v", "gone"], claims)
        self.assertEqual(visibility, RecordVisibility.HIDDEN)

    def test_coverage_says_the_recheck_queue_is_empty_when_all_claims_are_on_the_latest_patch(self):
        with DataDirectory([build_claim("fresh")]) as root:
            report = build_manual.render_coverage(datamodel.load_dataset(root))
        self.assertIn("Все утверждения проверены на последнем патче.", report)

    def test_invalid_data_blocks_the_build(self):
        with DataDirectory([build_claim("one", sources=("b1",))]) as root, tempfile.TemporaryDirectory() as out:
            with contextlib.redirect_stdout(io.StringIO()):
                exit_code = build_manual.main(root, Path(out))
            self.assertEqual(exit_code, 1)
            self.assertEqual(list(Path(out).iterdir()), [])

    def test_built_pages_have_lf_line_endings_on_any_system(self):
        with DataDirectory([build_claim("ok")]) as root, tempfile.TemporaryDirectory() as out:
            with contextlib.redirect_stdout(io.StringIO()):
                build_manual.main(root, Path(out))
            pages = sorted(Path(out).rglob("*.md"))
            pages_with_cr = [page.relative_to(out).as_posix() for page in pages if b"\r" in page.read_bytes()]
        # A topic page and a contents page per language, plus the coverage report.
        self.assertEqual(len(pages), 5)
        self.assertEqual(pages_with_cr, [])


def build_reference_claims():
    variant = {"statement": {"ru": "Иначе.", "en": "Otherwise."}, "sources": [{"source": "d1", "note": "иначе"}]}
    return [
        build_claim("v"),
        build_claim("d", status="disputed", variants=[variant]),
        build_claim("u", status="unverified", sources=("d1",)),
    ]


class ReferencePages(unittest.TestCase):
    def build_pages(self, **records):
        with DataDirectory(build_reference_claims(), **records) as root:
            dataset = datamodel.load_dataset(root)
            self.assertEqual(datamodel.validate_dataset(dataset), [])
            pages = dict(manual_reference_pages.render_reference_pages(dataset, "ru"))
            report = build_manual.render_coverage(dataset)
        return pages, report

    def test_contents_page_links_only_the_reference_pages_that_are_built(self):
        with DataDirectory(build_reference_claims(), cheats=[build_cheat("money")]) as root:
            dataset = datamodel.load_dataset(root)
        built = [name for name, _ in manual_reference_pages.render_reference_pages(dataset, "ru")]
        self.assertEqual(manual_reference_pages.list_reference_page_names(dataset), ["cheats"])
        self.assertEqual(built, ["cheats"])

    def test_record_with_an_unverified_claim_stays_off_the_page(self):
        controls = [
            build_control("shown", action={"ru": "Прыжок", "en": "Jump"}),
            build_control("hidden", claims=("v", "u"), action={"ru": "Слух", "en": "Rumour"}),
        ]
        pages, report = self.build_pages(controls=controls)
        self.assertIn("Прыжок", pages["controls"])
        self.assertNotIn("Слух", pages["controls"])
        self.assertIn("`hidden`", report)

    def test_record_on_a_disputed_claim_is_marked(self):
        pages, _ = self.build_pages(settings=[build_setting("vibration", claims=("v", "d"))])
        caveat_mark = manual_labels.REFERENCE_LABELS["ru"]["caveat_mark"]
        self.assertIn(f"| Settings > Controls > Vibration {caveat_mark} |", pages["settings"])

    def test_presses_are_shown_as_readable_captions(self):
        controls = [
            build_control("weapons", action={"ru": "Колесо", "en": "Wheel"}, input="hold:L1"),
            build_control("focus", action={"ru": "Фокус", "en": "Focus"}, input="L3+R3"),
            build_control("exit", action={"ru": "Выйти", "en": "Exit"}, input="double:triangle"),
        ]
        pages, _ = self.build_pages(controls=controls, cheats=[build_cheat("health")])
        self.assertIn("| Колесо | удерживать L1 |", pages["controls"])
        self.assertIn("| Фокус | L3 + R3 |", pages["controls"])
        self.assertIn("| Выйти | дважды △ |", pages["controls"])
        self.assertIn("| ↑ ↑ удерживать R1 |", pages["cheats"])

    def test_cheats_page_opens_with_the_trophy_warning(self):
        pages, _ = self.build_pages(cheats=[build_cheat("health")])
        warning = manual_labels.REFERENCE_LABELS["ru"]["cheats_warning"]
        page_lines = pages["cheats"].splitlines()
        self.assertEqual(page_lines[2], warning)

    def test_controls_follow_the_vocabulary_order_not_the_file_order(self):
        controls = [
            build_control("classic-aim", scheme="classic", context="aiming"),
            build_control("default-aim", context="aiming"),
            build_control("default-walk", context="on_foot"),
        ]
        pages, _ = self.build_pages(controls=controls)
        labels = manual_labels.REFERENCE_LABELS["ru"]
        headings = [line for line in pages["controls"].splitlines() if line.startswith("#")][1:]
        expected = [
            f"## {labels['schemes']['default']}",
            f"### {labels['contexts']['on_foot']}",
            f"### {labels['contexts']['aiming']}",
            f"## {labels['schemes']['classic']}",
            f"### {labels['contexts']['aiming']}",
        ]
        self.assertEqual(headings, expected)

    def test_page_is_built_only_for_kinds_that_have_records(self):
        pages, _ = self.build_pages(controls=[build_control("focus")])
        self.assertEqual(list(pages), ["controls"])

    def test_every_vocabulary_value_has_a_label_in_both_languages(self):
        vocabularies = {
            "schemes": game_reference.CONTROL_SCHEMES,
            "contexts": game_reference.CONTROL_CONTEXTS,
            "audiences": game_reference.SETTING_AUDIENCES,
            "button_captions": game_reference.DUALSENSE_BUTTONS,
            "press_modes": (*game_reference.PRESS_MODES, game_reference.TAP_MODE),
        }
        for lang, labels in manual_labels.REFERENCE_LABELS.items():
            for group, values in vocabularies.items():
                self.assertEqual(sorted(labels[group]), sorted(values), f"{lang} {group}")

    def test_reference_pages_are_written_with_lf_next_to_the_topic_pages(self):
        with DataDirectory(build_reference_claims(), cheats=[build_cheat("health")]) as root:
            with tempfile.TemporaryDirectory() as out, contextlib.redirect_stdout(io.StringIO()):
                build_manual.main(root, Path(out))
                written = sorted(page.relative_to(out).as_posix() for page in Path(out).rglob("cheats.md"))
                has_cr = any(b"\r" in (Path(out) / page).read_bytes() for page in written)
        self.assertEqual(written, ["en/cheats.md", "ru/cheats.md"])
        self.assertFalse(has_cr)

if __name__ == "__main__":
    unittest.main()
