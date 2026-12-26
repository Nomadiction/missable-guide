import contextlib
import dataclasses
import io
import json
import re
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import build_bundle  # noqa: E402
import bundle_content  # noqa: E402
import datamodel  # noqa: E402
import id_stability  # noqa: E402
from exit_codes import EXIT_INVALID_DATA, EXIT_OK  # noqa: E402
from fact_dataset import Dataset  # noqa: E402
from id_stability import REGISTRY_FILE_NAME  # noqa: E402
from test_collectible_reference import build_collectible  # noqa: E402
from test_datamodel import DataDirectory, build_claim, build_reference_claims  # noqa: E402
from test_guide_reference import build_guide, build_step  # noqa: E402
from test_region_reference import build_region  # noqa: E402
from test_story_reference import build_chapter, build_ending, build_mission  # noqa: E402
from test_vehicle_reference import build_vehicle  # noqa: E402

BUILT_AT = "2026-12-11T00:00:00+00:00"
# Dataset fields without the claims of a reference record: the fact layer, the gtadb landmarks, the guides, the map.
NON_RECORD_FIELDS = {"sources", "patches", "topics", "claims", "tips", "anchors", "guides", "map_cells", "errors"}


def build_story_claims():
    """Claims v and d from the reference fixture, plus w and x that only story records cite."""
    return [*build_reference_claims(), build_claim("w"), build_claim("x")]


def build_three_chapters():
    return [build_chapter("ch1", 1), build_chapter("ch2", 2), build_chapter("ch3", 3)]


def build_tip(tip_id, claim_id, **extra):
    advice = {"ru": "Да.", "en": "Yes."}
    return {"id": tip_id, "topic": "topic", "priority": 1, "advice": advice, "based_on": [claim_id], **extra}


def load_dataset(claims, **records):
    with DataDirectory(claims, **records) as root:
        return datamodel.load_dataset(root)


def build_bundle_files(claims, registry=None, **records):
    return build_bundle.build_bundle_files(load_dataset(claims, **records), registry or {}, BUILT_AT)


def read_manifest(files):
    return json.loads(files[-1].payload)


def read_named_file(files, name):
    return next(bundle_file.payload for bundle_file in files if bundle_file.name == name)


def read_main_file(files, lang="ru"):
    return json.loads(read_named_file(files, read_manifest(files)["files"][lang]))


def build_main_file(claims, lang="ru", **records):
    return read_main_file(build_bundle_files(claims, **records), lang)


def find_by_id(records, record_id):
    return next(record for record in records if record["id"] == record_id)


class BundleFacts(unittest.TestCase):
    def test_unverified_fact_stays_out_and_disputed_comes_with_its_variants(self):
        data = build_main_file(build_reference_claims())
        self.assertEqual([fact["id"] for fact in data["facts"]], ["v", "d"])
        variants = find_by_id(data["facts"], "d")["variants"]
        self.assertEqual(variants, [{"text": "Иначе.", "sources": ["d1"]}])

    def test_fact_carries_its_check_and_no_service_fields(self):
        data = build_main_file([build_claim("v", owner_hypothesis="H2")])
        fact = data["facts"][0]
        self.assertEqual((fact["patch"], fact["checked_at"], fact["sources"]), ("p1", "2026-12-09", ["b1", "c1"]))
        self.assertNotIn("owner_hypothesis", fact)
        self.assertNotIn("platforms", fact)

    def test_topic_lists_only_the_facts_that_reach_the_bundle_with_its_group(self):
        topic = build_main_file(build_reference_claims())["topics"][0]
        self.assertEqual((topic["facts"], topic["group"]), (["v", "d"], "story"))

    def test_topic_names_its_chapter_only_when_the_data_does(self):
        dataset = load_dataset(build_reference_claims())
        self.assertNotIn("chapter", read_main_file(build_bundle.build_bundle_files(dataset, {}, BUILT_AT))["topics"][0])
        dataset.topics["topic"]["chapter"] = "ch1"
        topic = read_main_file(build_bundle.build_bundle_files(dataset, {}, BUILT_AT))["topics"][0]
        self.assertEqual(topic["chapter"], "ch1")

    def test_topic_carries_its_sections_with_shown_facts_only(self):
        title = {"ru": "Раздел", "en": "Section"}
        claims = [build_claim("v"), build_claim("u", status="unverified", sources=("d2",))]
        sections = [
            {"id": "shown", "title": title, "claims": ["u", "v"]},
            {"id": "waiting", "title": title, "claims": ["u"]},
        ]
        dataset = load_dataset(claims, topic_sections=sections)
        topic = read_main_file(build_bundle.build_bundle_files(dataset, {}, BUILT_AT), lang="en")["topics"][0]
        self.assertEqual(topic["sections"], [{"id": "shown", "title": "Section", "facts": ["v"]}])

    def test_topic_without_sections_names_none(self):
        self.assertNotIn("sections", build_main_file(build_reference_claims())["topics"][0])

    def test_every_text_is_in_the_language_of_its_file(self):
        data = build_main_file(build_reference_claims(), lang="en", tips=[build_tip("t", "v")])
        self.assertEqual(data["topics"][0]["title"], "Topic")
        self.assertEqual(find_by_id(data["facts"], "v")["text"], "Fact.")
        self.assertEqual(find_by_id(data["facts"], "d")["variants"][0]["text"], "Otherwise.")
        self.assertEqual(data["tips"][0]["text"], "Yes.")

    def test_one_sources_file_holds_the_sources_shown_facts_cite_in_data_order(self):
        claims = [
            build_claim("v", sources=("b1", "notes")),
            build_claim("u", status="unverified", sources=("d2",)),
        ]
        files = build_bundle_files(claims)
        sources = json.loads(read_named_file(files, read_manifest(files)["sources"]))["sources"]
        self.assertEqual([source["id"] for source in sources], ["notes", "b1"])
        self.assertEqual(set(sources[0]), {"id", "name", "url", "tier"})

    def test_fact_keeps_its_own_spoiler_and_takes_its_topic_chapter(self):
        dataset = load_dataset([build_claim("v", spoiler=1)])
        dataset.topics["topic"]["chapter_min"] = 2
        data = read_main_file(build_bundle.build_bundle_files(dataset, {}, BUILT_AT))
        fact = data["facts"][0]
        self.assertEqual((fact["spoiler"], fact["chapter_min"]), (1, 2))

    def test_fact_and_tip_with_their_own_chapter_carry_it_in_place_of_the_topic_chapter(self):
        claims = [*build_reference_claims(), build_claim("late", spoiler=2, chapter_min=3)]
        data = build_main_file(claims, tips=[build_tip("t-late", "late", spoiler=2, chapter_min=3)])
        self.assertEqual(find_by_id(data["facts"], "late")["chapter_min"], 3)
        self.assertEqual(find_by_id(data["tips"], "t-late")["chapter_min"], 3)

    def test_topic_lists_only_its_own_facts(self):
        dataset = load_dataset(build_reference_claims())
        dataset.topics["other"] = {**dataset.topics["topic"], "id": "other"}
        dataset.claims["d"]["topic"] = "other"
        data = read_main_file(build_bundle.build_bundle_files(dataset, {}, BUILT_AT))
        self.assertEqual([topic["facts"] for topic in data["topics"]], [["v"], ["d"]])

    def test_main_file_names_the_groups_in_order_and_the_patches_of_shown_facts(self):
        dataset = load_dataset(build_reference_claims())
        dataset.patches["p2"] = {"id": "p2", "title_update": "940", "released_at": "2026-12-20"}
        dataset.claims["u"]["patch_checked"] = "p2"
        data = read_main_file(build_bundle.build_bundle_files(dataset, {}, BUILT_AT))
        self.assertEqual(data["groups"][:2], ["story", "money"])
        self.assertEqual(
            data["patches"], [{"id": "p1", "name": "930.087.001", "released_at": "2026-12-08", "notes_url": None}]
        )

    def test_patch_without_title_update_is_named_by_console_build_and_keeps_its_notes(self):
        dataset = load_dataset(build_reference_claims())
        notes_url = "https://support.example.test/launch-updates"
        dataset.patches["p1"] = {
            "id": "p1", "console_build": "PS5 01.002.002", "released_at": "2026-11-23", "notes_url": notes_url
        }
        data = read_main_file(build_bundle.build_bundle_files(dataset, {}, BUILT_AT))
        self.assertEqual(data["patches"], [
            {"id": "p1", "name": "PS5 01.002.002", "released_at": "2026-11-23", "notes_url": notes_url}
        ])


class BundleRecords(unittest.TestCase):
    def test_record_on_an_unverified_fact_stays_out_and_on_a_disputed_one_is_flagged(self):
        missions = [
            build_mission("sure", claims=("v",)),
            build_mission("argued", claims=("d",)),
            build_mission("rumour", claims=("u",)),
        ]
        data = build_main_file(build_reference_claims(), chapters=build_three_chapters(), missions=missions)
        self.assertEqual([(mission["id"], mission["disputed"]) for mission in data["missions"]],
                         [("sure", False), ("argued", True)])

    def test_tip_follows_the_same_rule(self):
        tips = [build_tip("t-sure", "v"), build_tip("t-argued", "d"), build_tip("t-rumour", "u")]
        data = build_main_file(build_reference_claims(), tips=tips)
        shown = [(tip["id"], tip["disputed"]) for tip in data["tips"]]
        self.assertEqual(shown, [("t-sure", False), ("t-argued", True)])

    def test_tip_takes_the_topic_spoiler_unless_it_has_its_own(self):
        tips = [build_tip("t-plain", "v"), build_tip("t-own", "v", spoiler=1)]
        data = build_main_file(build_reference_claims(), tips=tips)
        levels = [(tip["id"], tip["spoiler"], tip["chapter_min"]) for tip in data["tips"]]
        self.assertEqual(levels, [("t-plain", 2, 1), ("t-own", 1, 1)])

    def test_record_texts_are_in_one_language_and_claims_become_facts(self):
        missions = [build_mission("gone-fishing", title={"ru": "Рыбалка", "en": "Gone fishing"})]
        data = build_main_file(build_reference_claims(), lang="en", chapters=build_three_chapters(), missions=missions)
        mission = data["missions"][0]
        self.assertEqual((mission["title"], mission["facts"]), ("Gone fishing", ["v"]))
        self.assertNotIn("claims", mission)

    def test_ending_requirement_keeps_its_fact_next_to_the_text(self):
        data = build_main_file(build_reference_claims(), lang="en", chapters=build_three_chapters(),
                               endings=[build_ending("free")])
        self.assertEqual(data["endings"][0]["requirements"], [{"text": "Shoot.", "claim": "v"}])

    def test_service_field_of_a_record_stays_out(self):
        missions = [build_mission("gone-fishing", recheck_after_patch=True, title_is_common=True)]
        data = build_main_file(build_reference_claims(), chapters=build_three_chapters(), missions=missions)
        self.assertNotIn("recheck_after_patch", data["missions"][0])
        self.assertNotIn("title_is_common", data["missions"][0])

    def test_record_text_in_one_language_only_stops_the_build(self):
        missions = [build_mission("gone-fishing", note={"ru": "Только по-русски."})]
        dataset = load_dataset(build_reference_claims(), chapters=build_three_chapters(), missions=missions)
        with self.assertRaises(ValueError):
            build_bundle.build_bundle_files(dataset, {}, BUILT_AT)

    def test_every_kind_of_record_reaches_its_list(self):
        data = build_main_file(build_reference_claims(), chapters=build_three_chapters(),
                               vehicles=[build_vehicle("toros")], collectibles=[build_collectible("cards")])
        self.assertEqual([vehicle["id"] for vehicle in data["vehicles"]], ["toros"])
        self.assertEqual([collectible["id"] for collectible in data["collectibles"]], ["cards"])

    def test_kinds_list_covers_every_record_field_of_the_dataset(self):
        record_fields = {field.name for field in dataclasses.fields(Dataset)} - NON_RECORD_FIELDS
        self.assertEqual(set(bundle_content.list_reference_kinds(Dataset())), record_fields)


class BundleGuides(unittest.TestCase):
    def build_guides(self, *guides, lang="en"):
        missions = [build_mission("gone-fishing"), build_mission("clear-skies")]
        data = build_main_file(
            build_story_claims(), lang=lang, chapters=build_three_chapters(), missions=missions, guides=guides
        )
        return data["guides"]

    def test_place_carries_the_ids_of_the_shown_guides_that_name_it(self):
        where = {"ru": "На Ocean Beach.", "en": "On Ocean Beach.", "claims": ["v"]}
        regions = [build_region("ocean-beach", title={"ru": "Ocean Beach", "en": "Ocean Beach"}), build_region("dock")]
        data = build_main_file(build_story_claims(), regions=regions, guides=[build_guide("sell-drugs", where=where)])
        self.assertEqual(
            {place["id"]: place["guides"] for place in data["regions"]}, {"ocean-beach": ["sell-drugs"], "dock": []}
        )

    def test_guide_done_inside_a_mission_comes_out_with_its_id(self):
        when = {"ru": "В миссии.", "en": "In the mission.", "claims": ["v"], "during": "clear-skies"}
        self.assertEqual(self.build_guides(build_guide("g", when=when))[0]["when"]["during"], "clear-skies")

    def test_guide_comes_out_with_every_field_the_card_reads(self):
        guide = build_guide(
            "sell-drugs",
            steps=[build_step(2, claims=["w"]), build_step(1)],
            reward={"ru": "$3\u00a0400", "en": "$3,400", "claims": ["v"]},
            where={"ru": "У дома.", "en": "By the house.", "claims": ["x"], "location": "house"},
            when={"ru": "До отъезда.", "en": "Before leaving.", "claims": ["v"], "before": "clear-skies"},
            covers={"facts": ["x", "v"], "missions": ["gone-fishing"]},
        )
        self.assertEqual(self.build_guides(guide), [{
            "id": "sell-drugs",
            "topic": "topic",
            "title": "Do the job",
            "spoiler": 1,
            "chapter_min": 1,
            "steps": [{"n": 2, "text": "Step 2.", "facts": ["w"]}, {"n": 1, "text": "Step 1.", "facts": ["v"]}],
            "reward": {"text": "$3,400", "facts": ["v"]},
            "where": {"text": "By the house.", "facts": ["x"], "location": "house"},
            "when": {"text": "Before leaving.", "facts": ["v"], "before": "clear-skies"},
            "mark": {"kind": "fact", "id": "v"},
            "covers": {"facts": ["v", "x"], "missions": ["gone-fishing"]},
            "facts": ["w", "v", "x"],
            "disputed": False,
        }])

    def test_guide_texts_are_in_the_language_of_the_file(self):
        guide = self.build_guides(build_guide("sell-drugs"), lang="ru")[0]
        self.assertEqual((guide["title"], guide["steps"][0]["text"]), ("Сделать дело", "Шаг 1."))

    def test_guide_marked_by_a_mission_covers_it(self):
        guide = self.build_guides(build_guide("go-fishing", mark={"mission": "gone-fishing"}))[0]
        self.assertEqual(guide["mark"], {"kind": "mission", "id": "gone-fishing"})
        self.assertEqual(guide["covers"], {"facts": [], "missions": ["gone-fishing"]})

    def test_guide_on_an_unverified_fact_stays_out_and_on_a_disputed_one_is_flagged(self):
        guides = self.build_guides(
            build_guide("sure"),
            build_guide("argued", steps=[build_step(1), build_step(2, claims=["d"])]),
            build_guide("rumour", steps=[build_step(1), build_step(2, claims=["u"])]),
        )
        self.assertEqual([(guide["id"], guide["disputed"]) for guide in guides], [("sure", False), ("argued", True)])


class CardBadges(unittest.TestCase):
    def build_facts(self, missions=(), collectibles=(), chapters=None):
        data = build_main_file(build_story_claims(), chapters=chapters or build_three_chapters(),
                               missions=list(missions), collectibles=list(collectibles))
        return {fact["id"]: fact for fact in data["facts"]}

    def test_fact_applies_from_the_earliest_chapter_of_the_missions_citing_it(self):
        facts = self.build_facts([
            build_mission("late", chapter="ch3", claims=("w",)),
            build_mission("early", chapter="ch2", claims=("w",)),
        ])
        self.assertEqual(facts["w"]["from_chapter"], 2)
        self.assertEqual(facts["w"]["chapter_min"], 1)

    def test_fact_no_record_cites_applies_from_its_topic_chapter(self):
        facts = self.build_facts([build_mission("late", chapter="ch3", claims=("w",))])
        self.assertEqual(facts["x"]["from_chapter"], 1)

    def test_collectible_gives_the_chapter_it_becomes_available_from(self):
        facts = self.build_facts(collectibles=[
            build_collectible("flamingos", claims=("w",), available_from="ch3"),
            build_collectible("cards", claims=("x",)),
        ])
        self.assertEqual(facts["w"]["from_chapter"], 3)
        self.assertEqual(facts["x"]["from_chapter"], 1)

    def test_hidden_mission_or_chapter_gives_no_badge(self):
        chapters = [*build_three_chapters()[:2], build_chapter("ch3", 3, claims=("u",))]
        facts = self.build_facts([
            build_mission("rumour", chapter="ch2", claims=("w", "u"), missable=True),
            build_mission("unreleased", chapter="ch3", claims=("x",)),
        ], chapters=chapters)
        self.assertEqual((facts["w"]["from_chapter"], facts["w"]["missable"]), (1, False))
        self.assertEqual(facts["x"]["from_chapter"], 1)

    def test_fact_is_missable_when_a_record_citing_it_is(self):
        facts = self.build_facts(
            [
                build_mission("gone", chapter="ch2", claims=("w",), missable=True),
                build_mission("calm", chapter="ch2", claims=("v",)),
            ],
            [build_collectible("cards", claims=("x",), missable=True)],
        )
        self.assertEqual([facts[claim_id]["missable"] for claim_id in ("w", "x", "v")], [True, True, False])

    def test_fact_marked_missable_needs_no_record(self):
        claims = [*build_reference_claims(), build_claim("w", missable=True), build_claim("x", missable=False)]
        facts = {fact["id"]: fact for fact in build_main_file(claims)["facts"]}
        self.assertEqual((facts["w"]["missable"], facts["x"]["missable"]), (True, False))


class BundleMap(unittest.TestCase):
    def setUp(self):
        regions = [
            build_region("vice-dale", kind="county", title={"ru": "Округ Vice-Dale", "en": "Vice-Dale County"}),
            build_region("vice-city", parent="vice-dale"),
            build_region("rumour-town", parent="vice-dale", claims=("u",)),
        ]
        self.files = build_bundle_files(build_reference_claims(), regions=regions)

    def test_map_layout_holds_only_the_cells_of_shown_places(self):
        cells = read_main_file(self.files)["map_layout"]
        self.assertEqual([cell["id"] for cell in cells], ["vice-dale", "vice-city"])

    def test_each_grid_gets_a_drawing_of_its_shown_places_in_each_language(self):
        maps = read_manifest(self.files)["maps"]
        self.assertEqual({lang: sorted(grids) for lang, grids in maps.items()},
                         {"ru": ["state", "vice-dale"], "en": ["state", "vice-dale"]})
        self.assertRegex(maps["ru"]["state"], r"^map\.ru\.state\.[0-9a-f]{12}\.svg$")
        drawing = read_named_file(self.files, maps["en"]["vice-dale"]).decode("utf-8")
        self.assertEqual(re.findall(r'data-place="([^"]+)"', drawing), ["vice-city"])

    def test_manifest_holds_each_drawing_height_as_drawn(self):
        manifest = read_manifest(self.files)
        for grid_id, file_name in manifest["maps"]["ru"].items():
            drawing = read_named_file(self.files, file_name).decode("utf-8")
            view_box_height = int(re.search(r'viewBox="0 0 \d+ (\d+)"', drawing).group(1))
            self.assertEqual(manifest["map_heights"][grid_id], view_box_height)

    def test_russian_drawing_names_the_kind_of_place_in_russian(self):
        maps = read_manifest(self.files)["maps"]
        labels = {lang: read_named_file(self.files, maps[lang]["state"]).decode("utf-8") for lang in ("ru", "en")}
        self.assertIn(">Округ Vice-Dale<", labels["ru"])
        self.assertIn(">Vice-Dale County<", labels["en"])


class BundleManifest(unittest.TestCase):
    def build_manifest_with_patches(self, patches, checked_by_claim):
        dataset = load_dataset(build_reference_claims())
        dataset.patches.update({patch["id"]: patch for patch in patches})
        for claim_id, patch_id in checked_by_claim.items():
            dataset.claims[claim_id]["patch_checked"] = patch_id
        return read_manifest(build_bundle.build_bundle_files(dataset, {}, BUILT_AT))

    def test_manifest_names_the_newest_patch_a_shown_fact_was_checked_against(self):
        manifest = self.build_manifest_with_patches(
            [{"id": "p2", "title_update": "940", "released_at": "2026-12-20"},
             {"id": "p3", "title_update": "950", "released_at": "2026-12-30"}],
            {"d": "p2", "u": "p3"},
        )
        self.assertEqual(manifest["patch"], {"id": "p2", "name": "940", "released_at": "2026-12-20", "notes_url": None})
        self.assertEqual(manifest["built_at"], BUILT_AT)

    def test_newer_patch_wins_even_with_an_earlier_id(self):
        manifest = self.build_manifest_with_patches(
            [{"id": "p0", "title_update": "940", "released_at": "2026-12-20"}], {"d": "p0"}
        )
        self.assertEqual(manifest["patch"]["id"], "p0")

    def test_two_patches_of_one_day_resolve_by_id(self):
        same_day = "2026-12-08"
        manifest = self.build_manifest_with_patches(
            [{"id": "p0", "title_update": "929", "released_at": same_day}], {"d": "p0"}
        )
        self.assertEqual(manifest["patch"]["id"], "p1")
        # The later id wins whichever of the two comes first in data/.
        manifest = self.build_manifest_with_patches(
            [{"id": "p9", "title_update": "931", "released_at": same_day}], {"d": "p9"}
        )
        self.assertEqual(manifest["patch"]["id"], "p9")

    def test_manifest_has_no_patch_while_no_fact_is_shown(self):
        files = build_bundle_files([build_claim("u", status="unverified", sources=("d1",))])
        self.assertIsNone(read_manifest(files)["patch"])

    def test_version_and_file_name_change_with_the_content_they_cover(self):
        first = read_manifest(build_bundle_files([build_claim("v")]))
        second = read_manifest(build_bundle_files([build_claim("v", statement={"ru": "Другое.", "en": "Fact."})]))
        self.assertNotEqual(first["version"], second["version"])
        self.assertNotEqual(first["files"]["ru"], second["files"]["ru"])
        self.assertEqual(first["files"]["en"], second["files"]["en"])

    def test_version_changes_with_the_sources_and_the_replacements(self):
        base = read_manifest(build_bundle_files([build_claim("v")]))["version"]
        other_source = read_manifest(build_bundle_files([build_claim("v", sources=("b1", "c2"))]))["version"]
        replacement = {"kind": "missions", "old": "a", "new": "b"}
        replaced = read_manifest(build_bundle_files([build_claim("v")], registry={"replacements": [replacement]}))
        self.assertNotEqual(base, other_source)
        self.assertNotEqual(base, replaced["version"])

    def test_manifest_carries_the_replacements_and_the_gtadb_attribution(self):
        replacement = {"kind": "missions", "old": "old-name", "new": "gone-fishing"}
        manifest = read_manifest(build_bundle_files([build_claim("v")], registry={"replacements": [replacement]}))
        self.assertEqual(manifest["replacements"], [replacement])
        self.assertIn("gtadb.org", manifest["attribution"])


class BundleWrite(unittest.TestCase):
    def run_main(self, claims, registry=None, out_dir_files=(), **records):
        with DataDirectory(claims, chapters=build_three_chapters(), **records) as root, tempfile.TemporaryDirectory() as out:
            if registry is not None:
                (root / REGISTRY_FILE_NAME).write_text(yaml.safe_dump(registry), encoding="utf-8")
            out_dir = Path(out) / "bundle"
            out_dir.mkdir()
            for name in out_dir_files:
                (out_dir / name).write_text("{}", encoding="utf-8")
            report = io.StringIO()
            with contextlib.redirect_stdout(report):
                exit_code = build_bundle.main(root, out_dir)
            return exit_code, sorted(path.name for path in out_dir.iterdir()), report.getvalue()

    def test_same_data_gives_the_same_bytes(self):
        self.assertEqual(build_bundle_files(build_reference_claims()), build_bundle_files(build_reference_claims()))

    def test_guide_step_without_its_text_is_a_report_line_after_a_release_too(self):
        step = build_step(1)
        del step["en"]
        registry = {"guides": ["job"], "guide_steps": {"job": {1: "Step 1."}}}
        missions = [build_mission("gone-fishing"), build_mission("clear-skies")]
        exit_code, names, report = self.run_main(
            build_story_claims(), registry, missions=missions, guides=[build_guide("job", steps=[step])]
        )
        self.assertEqual((exit_code, names), (EXIT_INVALID_DATA, []))
        self.assertIn("guide job: step 1 needs a text in ru and en", report)

    def test_invalid_data_writes_nothing(self):
        exit_code, names, report = self.run_main([build_claim("v", status="maybe")])
        self.assertEqual((exit_code, names), (EXIT_INVALID_DATA, []))
        self.assertIn("Bundle not built", report)

    def test_mission_without_a_chapter_is_reported_and_does_not_crash_the_build(self):
        mission = build_mission("m")
        del mission["chapter"]
        exit_code, names, report = self.run_main([build_claim("v")], missions=[mission])
        self.assertEqual((exit_code, names), (EXIT_INVALID_DATA, []))
        self.assertIn("Bundle not built", report)

    def test_broken_registry_stops_the_build(self):
        exit_code, names, report = self.run_main([build_claim("v")], registry={"missions": "gone-fishing"})
        self.assertEqual((exit_code, names), (EXIT_INVALID_DATA, []))
        self.assertIn("missions must be a list of ids", report)

    def test_mission_marks_over_one_storage_value_stop_the_build(self):
        with mock.patch.object(id_stability, "CLOUD_VALUE_LIMIT", 1):
            exit_code, names, report = self.run_main([build_claim("v")])
        self.assertEqual((exit_code, names), (EXIT_INVALID_DATA, []))
        self.assertIn("more than the app keeps for them", report)

    def test_released_id_gone_from_data_stops_the_build(self):
        exit_code, names, report = self.run_main([build_claim("v")], registry={"missions": ["old-name"]})
        self.assertEqual((exit_code, names), (EXIT_INVALID_DATA, []))
        self.assertIn("released missions id 'old-name'", report)

    def test_new_build_replaces_the_previous_files(self):
        old_files = ("data.ru.000000000000.json", "map.state.000000000000.svg")
        exit_code, names, _ = self.run_main([build_claim("v")], out_dir_files=old_files)
        self.assertEqual(exit_code, EXIT_OK)
        self.assertEqual(len(names), 4)
        self.assertFalse(set(old_files) & set(names))


if __name__ == "__main__":
    unittest.main()
