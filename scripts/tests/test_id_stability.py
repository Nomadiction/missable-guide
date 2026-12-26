import contextlib
import io
import json
import re
import sys
import types
import unittest
from pathlib import Path
from unittest import mock

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import datamodel  # noqa: E402
import id_stability  # noqa: E402
import record_release  # noqa: E402
import step_stability  # noqa: E402
from exit_codes import EXIT_INVALID_DATA, EXIT_OK  # noqa: E402
from test_datamodel import DataDirectory, build_claim  # noqa: E402
from test_guide_reference import build_guide, build_step  # noqa: E402
from test_story_reference import build_mission, build_story_chapters  # noqa: E402


def build_released_dataset(mission_ids=("gone-fishing",)):
    """A dataset whose missions carry the given ids, loaded the way the build loads it."""
    missions = [build_mission(mission_id) for mission_id in mission_ids]
    with DataDirectory([build_claim("v")], chapters=build_story_chapters(), missions=missions) as root:
        return datamodel.load_dataset(root)


def build_guide_dataset(*guides):
    with DataDirectory([build_claim("v")], chapters=build_story_chapters(), guides=list(guides)) as root:
        return datamodel.load_dataset(root)


def build_steps_dataset(texts, guide_id="job"):
    """A dataset of one guide with the English text of each step by its number, in the order given."""
    return build_guide_dataset(build_guide(guide_id, steps=[build_step(n, en=text) for n, text in texts.items()]))


class ReleasedSteps(unittest.TestCase):
    BUY = "Buy the van at the lot."
    DRIVE = "Drive it to the pier before noon."
    SELL = "Hand the crates to Boobie."

    def setUp(self):
        self.registry = id_stability.add_released_ids({}, build_steps_dataset({1: self.BUY, 2: self.DRIVE}))

    def check(self, texts, guide_id="job"):
        return id_stability.check_released_ids(self.registry, build_steps_dataset(texts, guide_id))

    def test_new_step_with_a_free_number_may_stand_anywhere(self):
        self.assertEqual(self.check({1: self.BUY, 3: self.SELL, 2: self.DRIVE}), [])

    def test_step_put_in_the_middle_with_a_taken_number_is_reported(self):
        self.assertEqual(
            self.check({1: self.BUY, 2: self.SELL, 3: self.DRIVE}),
            [f"guide job: released step n 2 is now n 3: {step_stability.HOW_TO_CHANGE_A_STEP}"],
        )

    def test_reworded_step_passes_and_another_action_does_not(self):
        self.assertEqual(self.check({1: "Buy the red van at the lot.", 2: self.DRIVE}), [])
        errors = self.check({1: self.SELL, 2: self.DRIVE})
        self.assertEqual(len(errors), 1)
        self.assertTrue(errors[0].startswith("guide job: step n 1 is no longer the released one"))

    def test_number_of_a_step_gone_since_a_release_stays_taken(self):
        self.assertEqual(self.check({1: self.BUY}), [])
        self.registry = id_stability.add_released_ids(self.registry, build_steps_dataset({1: self.BUY}))
        self.assertEqual(self.registry["guide_steps"], {"job": {2: None, 1: self.BUY}})
        self.registry = id_stability.add_released_ids(self.registry, build_steps_dataset({1: self.BUY}))
        self.assertEqual(
            self.check({1: self.BUY, 2: self.SELL}),
            [f"guide job: step n 2 belonged to a released step that is gone: {step_stability.HOW_TO_CHANGE_A_STEP}"],
        )

    def test_steps_follow_a_renamed_guide(self):
        self.registry["replacements"] = [{"kind": "guides", "old": "job", "new": "big-job"}]
        errors = self.check({1: self.DRIVE, 2: self.BUY}, "big-job")
        self.assertEqual([error.split(":")[0] for error in errors], ["guide big-job", "guide big-job"])
        renamed = id_stability.add_released_ids(self.registry, build_steps_dataset({1: self.BUY}, "big-job"))
        self.assertEqual(renamed["guide_steps"], {"big-job": {1: self.BUY, 2: None}})

    def test_registry_from_before_the_steps_checks_none(self):
        self.assertEqual(id_stability.check_released_ids({"guides": ["job"]}, build_steps_dataset({1: self.SELL})), [])


class ReleasedIds(unittest.TestCase):
    def test_released_id_gone_without_a_replacement_is_reported(self):
        errors = id_stability.check_released_ids({"missions": ["gone-fishing", "old-name"]}, build_released_dataset())
        self.assertEqual(errors, ["released missions id 'old-name' is gone from data/ and has no replacement"])

    def test_released_id_gone_with_a_replacement_passes(self):
        registry = {
            "missions": ["old-name"],
            "replacements": [{"kind": "missions", "old": "old-name", "new": "gone-fishing"}],
        }
        self.assertEqual(id_stability.check_released_ids(registry, build_released_dataset()), [])

    def test_replacement_pointing_to_a_missing_id_is_reported(self):
        registry = {
            "missions": ["old-name"],
            "replacements": [{"kind": "missions", "old": "old-name", "new": "new-name"}],
        }
        errors = id_stability.check_released_ids(registry, build_released_dataset())
        self.assertIn("replacement of missions id 'old-name' points to 'new-name', which is not in data/", errors)

    def test_replacement_of_an_id_still_in_data_is_reported(self):
        registry = {
            "missions": ["gone-fishing", "first-catch"],
            "replacements": [{"kind": "missions", "old": "gone-fishing", "new": "first-catch"}],
        }
        errors = id_stability.check_released_ids(registry, build_released_dataset(("gone-fishing", "first-catch")))
        self.assertEqual(errors, ["replacement of missions id 'gone-fishing' names an id still in data/"])

    def test_id_of_one_kind_does_not_cover_the_same_id_of_another(self):
        errors = id_stability.check_released_ids({"locations": ["gone-fishing"]}, build_released_dataset())
        self.assertEqual(errors, ["released locations id 'gone-fishing' is gone from data/ and has no replacement"])

    def test_replacement_of_another_kind_does_not_cover_a_gone_id(self):
        registry = {
            "missions": ["old-name"],
            "replacements": [{"kind": "locations", "old": "old-name", "new": "gone-fishing"}],
        }
        errors = id_stability.check_released_ids(registry, build_released_dataset())
        self.assertIn("released missions id 'old-name' is gone from data/ and has no replacement", errors)

    def test_release_records_every_tracked_kind_under_its_own_key(self):
        # Only the tracked record lists are read, so a stand-in keeps the test free of region and map fixtures.
        guides = {"g": {"steps": [], "mark": {"fact": "guide-mark"}}}
        claims = {"guide-mark": build_claim("guide-mark"), "plain": build_claim("plain")}
        dataset = types.SimpleNamespace(
            missions={"m": {"chapter": 1, "claims": []}},
            collectibles={"c": {"claims": []}},
            locations={"l": {}},
            guides=guides,
            claims=claims,
            chapters={},
        )
        registry = id_stability.add_released_ids({}, dataset)
        ids = {"missions": ["m"], "collectibles": ["c"], "locations": ["l"], "guides": ["g"]}
        expected = {**ids, "facts": ["guide-mark"]}
        self.assertEqual(registry, {**expected, "replacements": [], "guide_steps": {"g": {}}})

    def test_fact_with_a_mark_gone_without_a_replacement_is_reported_and_one_that_lost_its_tick_is_not(self):
        dataset = build_released_dataset()
        self.assertEqual(id_stability.check_released_ids({"facts": ["v"]}, dataset), [])
        self.assertEqual(
            id_stability.check_released_ids({"facts": ["gone"]}, dataset),
            ["released facts id 'gone' is gone from data/ and has no replacement"],
        )

    def test_released_guide_gone_without_a_replacement_is_reported(self):
        errors = id_stability.check_released_ids({"guides": ["old-guide"]}, build_released_dataset())
        self.assertEqual(errors, ["released guides id 'old-guide' is gone from data/ and has no replacement"])

    def test_registry_from_before_the_guides_is_sound(self):
        with DataDirectory([build_claim("v")], guides=[build_guide("take-bike")]) as root:
            (root / id_stability.REGISTRY_FILE_NAME).write_text("missions: []\n", encoding="utf-8")
            registry, errors = id_stability.read_registry(root)
            dataset = datamodel.load_dataset(root)
        self.assertEqual((errors, id_stability.check_released_ids(registry, dataset)), ([], []))

    def test_registry_without_a_file_is_empty(self):
        with DataDirectory([build_claim("v")]) as root:
            self.assertEqual(id_stability.read_registry(root), ({}, []))


class MarkStorage(unittest.TestCase):
    def test_mission_ids_that_fit_one_value_pass(self):
        dataset = build_released_dataset(("gone-fishing", "first-catch"))
        size = len(json.dumps(["gone-fishing", "first-catch"], separators=(",", ":")))
        with mock.patch.object(id_stability, "CLOUD_VALUE_LIMIT", size):
            self.assertEqual(id_stability.check_mark_storage(dataset), [])

    def test_mission_ids_over_one_value_are_reported(self):
        dataset = build_released_dataset(("gone-fishing", "first-catch"))
        size = len(json.dumps(["gone-fishing", "first-catch"], separators=(",", ":")))
        with mock.patch.object(id_stability, "CLOUD_VALUE_LIMIT", size - 1):
            errors = id_stability.check_mark_storage(dataset)
        self.assertEqual(len(errors), 1)
        self.assertIn(f"take {size} characters", errors[0])

    def test_missable_fact_ids_over_one_value_are_reported_and_plain_facts_are_not_counted(self):
        claims = {"motel-shotgun": {"missable": True}, "gun-price": {}}
        dataset = types.SimpleNamespace(missions={}, collectibles={}, claims=claims, locations={}, chapters={}, guides={})
        size = len(json.dumps(["motel-shotgun"], separators=(",", ":")))
        with mock.patch.object(id_stability, "CLOUD_VALUE_LIMIT", size - 1):
            errors = id_stability.check_mark_storage(dataset)
        self.assertEqual(len(errors), 1)
        self.assertIn(f"missable and guide facts take {size} characters", errors[0])

    def test_facts_cited_by_a_missable_record_are_counted_as_missable(self):
        claims = {"job-gone": {}, "card-gone": {}, "job-stays": {}}
        dataset = types.SimpleNamespace(
            missions={
                "a": {"chapter": "chapter-1", "missable": True, "claims": ["job-gone"]},
                "b": {"chapter": "chapter-1", "claims": ["job-stays"]},
            },
            collectibles={"cards": {"missable": True, "claims": ["card-gone"]}},
            claims=claims,
            locations={},
            chapters={},
            guides={},
        )
        size = len(json.dumps(["job-gone", "card-gone"], separators=(",", ":")))
        with mock.patch.object(id_stability, "CLOUD_VALUE_LIMIT", size - 1):
            errors = id_stability.check_mark_storage(dataset)
        self.assertEqual(len(errors), 1)
        self.assertIn(f"missable and guide facts take {size} characters", errors[0])

    def test_map_point_ids_over_one_value_are_reported(self):
        dataset = types.SimpleNamespace(
            missions={}, collectibles={}, claims={}, locations={"pier-card": {}}, chapters={}, guides={}
        )
        size = len(json.dumps(["pier-card"], separators=(",", ":")))
        with mock.patch.object(id_stability, "CLOUD_VALUE_LIMIT", size - 1):
            errors = id_stability.check_mark_storage(dataset)
        self.assertEqual(len(errors), 1)
        self.assertIn(f"map points take {size} characters", errors[0])

    def test_map_points_may_fill_all_their_parts_and_no_more(self):
        # 59 characters with the quotes and 60 with the comma, so a part of 4096 is sure of 4023.
        for points, count in ((268, 0), (269, 1)):
            locations = {f"{number:p>57}": {} for number in range(points)}
            dataset = types.SimpleNamespace(
                missions={}, collectibles={}, claims={}, locations=locations, chapters={}, guides={}
            )
            with self.subTest(points=points):
                self.assertEqual(len(id_stability.check_mark_storage(dataset)), count)

    def test_markable_facts_may_fill_both_their_parts_and_no_more(self):
        # As long as the ids above, and two parts are sure of 134 of them.
        for facts, count in ((134, 0), (135, 1)):
            claims = {f"{number:p>57}": {"missable": True} for number in range(facts)}
            dataset = types.SimpleNamespace(
                missions={}, collectibles={}, claims=claims, locations={}, chapters={}, guides={}
            )
            with self.subTest(facts=facts):
                self.assertEqual(len(id_stability.check_mark_storage(dataset)), count)

    def test_guide_steps_may_fill_both_their_parts_and_no_more(self):
        # 59 characters with the quotes, the colon and the mask 7, 60 with the comma, so two parts are sure of 134.
        steps = [build_step(1), build_step(2), build_step(3)]
        for count, errors in ((134, 0), (135, 1)):
            ids = [f"{number:g>55}" for number in range(count)]
            mark = {"mission": "gone-fishing"}
            guides = {guide_id: build_guide(guide_id, steps=steps, mark=mark) for guide_id in ids}
            dataset = types.SimpleNamespace(
                missions={}, collectibles={}, claims={}, locations={}, chapters={}, guides=guides
            )
            with self.subTest(guides=count):
                self.assertEqual(len(id_stability.check_mark_storage(dataset)), errors)

    def test_the_app_and_the_check_name_the_number_of_parts_alike(self):
        store = Path(__file__).parents[2] / "project" / "src" / "libs" / "progress" / "createCountStore.ts"
        found = re.search(r"const PART_COUNT_KEY = '(\w+)';", store.read_text(encoding="utf-8"))
        self.assertEqual(id_stability.PART_COUNT_ENTRY, f',"{found.group(1)}":2')

    def test_the_app_and_the_check_split_the_marks_alike(self):
        progress = Path(__file__).parents[2] / "project" / "src" / "libs" / "progress"
        keys = (progress / "constants" / "progressKey.ts").read_text(encoding="utf-8")
        for name, expected in (
            ("LOCATIONS_MAX_PARTS", id_stability.MAP_POINT_PARTS),
            ("FACTS_MAX_PARTS", id_stability.MARKABLE_FACT_PARTS),
            ("STEPS_MAX_PARTS", id_stability.GUIDE_STEP_PARTS),
        ):
            with self.subTest(name=name):
                found = re.search(rf"const {name} = (\d+);", keys)
                self.assertEqual(int(found.group(1)), expected)

    def test_fact_that_marks_a_guide_is_counted_with_the_missable_ones_once(self):
        claims = {"motel-shotgun": {"missable": True}, "bike-taken": {}, "gun-price": {}}
        guides = {
            "take-shotgun": build_guide("take-shotgun", mark={"fact": "motel-shotgun"}),
            "take-bike": build_guide("take-bike", mark={"fact": "bike-taken"}),
            "do-job": build_guide("do-job", mark={"mission": "gone-fishing"}),
        }
        dataset = types.SimpleNamespace(
            missions={}, collectibles={}, claims=claims, locations={}, chapters={}, guides=guides
        )
        size = len(json.dumps(["motel-shotgun", "bike-taken"], separators=(",", ":")))
        with mock.patch.object(id_stability, "CLOUD_VALUE_LIMIT", size - 1):
            errors = id_stability.check_mark_storage(dataset)
        self.assertIn(f"missable and guide facts take {size} characters", errors[0])

    def test_step_marks_of_all_guides_are_measured_with_every_step_done(self):
        steps = [build_step(1), build_step(30)]
        guides = {"take-bike": build_guide("take-bike", steps=steps, mark={"mission": "gone-fishing"})}
        dataset = types.SimpleNamespace(
            missions={}, collectibles={}, claims={}, locations={}, chapters={}, guides=guides
        )
        # Bits 0 and 29: the steps 1 and 30.
        size = len('{"take-bike":536870913}')
        with mock.patch.object(id_stability, "CLOUD_VALUE_LIMIT", size):
            self.assertEqual(id_stability.check_mark_storage(dataset), [])
        with mock.patch.object(id_stability, "CLOUD_VALUE_LIMIT", size - 1):
            errors = id_stability.check_mark_storage(dataset)
        self.assertEqual(len(errors), 1)
        self.assertIn(f"guide steps take {size} characters", errors[0])


class RegistryShape(unittest.TestCase):
    def read_registry_text(self, text):
        with DataDirectory([build_claim("v")]) as root:
            (root / id_stability.REGISTRY_FILE_NAME).write_text(text, encoding="utf-8")
            return id_stability.read_registry(root)

    def test_sound_registry_is_read_without_errors(self):
        text = "missions: [a]\nreplacements:\n- {kind: missions, old: a, new: b}\n"
        registry, errors = self.read_registry_text(text)
        self.assertEqual((registry["missions"], errors), (["a"], []))

    def test_replacement_with_a_missing_field_or_unknown_kind_is_reported(self):
        text = "replacements:\n- {kind: missions, old: a}\n- {kind: weapons, old: a, new: b}\n"
        registry, errors = self.read_registry_text(text)
        self.assertEqual(registry, {})
        rule = "needs kind, old and new as text, kind one of missions, collectibles, locations, guides, facts"
        self.assertEqual(errors, [f"released_ids.yaml: replacement {number} {rule}" for number in (1, 2)])

    def test_empty_file_is_an_empty_registry(self):
        self.assertEqual(self.read_registry_text(""), ({}, []))

    def test_id_that_is_not_text_is_reported(self):
        _, errors = self.read_registry_text("missions: [1]\n")
        self.assertEqual(errors, ["released_ids.yaml: missions must be a list of ids"])

    def test_unknown_key_and_a_kind_that_is_not_a_list_are_reported(self):
        _, errors = self.read_registry_text("mission: [a]\nlocations: a\nreplacements: {}\n")
        self.assertEqual(errors, [
            "released_ids.yaml: unknown key 'mission'",
            "released_ids.yaml: locations must be a list of ids",
            "released_ids.yaml: replacements must be a list",
        ])

    def test_steps_without_numbers_or_texts_are_reported(self):
        expected = "guide_steps must map a guide to its step numbers and texts"
        for steps in ("[job]", "{job: [Buy it.]}", "{job: {first: Buy it.}}", "{job: {1: 5}}"):
            with self.subTest(steps=steps):
                _, errors = self.read_registry_text(f"guide_steps: {steps}\n")
                self.assertEqual(errors, [f"released_ids.yaml: {expected}"])
        self.assertEqual(self.read_registry_text("guide_steps: {job: {1: Buy it., 2: null}}\n")[1], [])

    def test_broken_yaml_is_a_report_line_with_its_place(self):
        _, errors = self.read_registry_text("missions: [a\n")
        self.assertEqual(len(errors), 1)
        self.assertRegex(errors[0], r"^released_ids\.yaml: cannot read YAML at line \d+")


class RecordRelease(unittest.TestCase):
    def test_new_ids_are_appended_and_old_ones_kept(self):
        registry = {"missions": ["old-name"]}
        updated = id_stability.add_released_ids(registry, build_released_dataset(("gone-fishing", "old-name")))
        self.assertEqual(updated["missions"], ["old-name", "gone-fishing"])
        self.assertEqual((updated["collectibles"], updated["replacements"]), ([], []))

    def test_broken_registry_is_left_as_it_is(self):
        broken = "missions: gone-fishing\nreplacements:\n- {kind: missions, old: a, new: b}\n"
        with DataDirectory([build_claim("v")], chapters=build_story_chapters()) as root:
            registry_path = root / id_stability.REGISTRY_FILE_NAME
            registry_path.write_text(broken, encoding="utf-8")
            with contextlib.redirect_stdout(io.StringIO()):
                exit_code = record_release.main(root)
            self.assertEqual(exit_code, EXIT_INVALID_DATA)
            self.assertEqual(registry_path.read_text(encoding="utf-8"), broken)

    def test_invalid_data_records_nothing(self):
        with DataDirectory([build_claim("v", status="maybe")]) as root:
            with contextlib.redirect_stdout(io.StringIO()):
                exit_code = record_release.main(root)
            self.assertEqual(exit_code, EXIT_INVALID_DATA)
            self.assertFalse((root / id_stability.REGISTRY_FILE_NAME).exists())

    def test_recording_twice_changes_nothing(self):
        missions = [build_mission("gone-fishing")]
        with DataDirectory([build_claim("v")], chapters=build_story_chapters(), missions=missions) as root:
            with contextlib.redirect_stdout(io.StringIO()):
                first_code = record_release.main(root)
                first = (root / id_stability.REGISTRY_FILE_NAME).read_text(encoding="utf-8")
                record_release.main(root)
            second = (root / id_stability.REGISTRY_FILE_NAME).read_text(encoding="utf-8")
        self.assertEqual(first_code, EXIT_OK)
        self.assertEqual(first, second)
        self.assertEqual(yaml.safe_load(first)["missions"], ["gone-fishing"])

    def test_moved_step_number_records_nothing(self):
        guide = build_guide("job", steps=[build_step(1, en="Buy a van."), build_step(2, en="Drive it to the pier.")])
        moved = build_guide("job", steps=[build_step(1, en="Drive it to the pier."), build_step(2, en="Buy a van.")])
        released = id_stability.add_released_ids({}, build_guide_dataset(guide))
        with DataDirectory([build_claim("v")], chapters=build_story_chapters(), guides=[moved]) as root:
            id_stability.write_registry(root, released)
            before = (root / id_stability.REGISTRY_FILE_NAME).read_text(encoding="utf-8")
            with contextlib.redirect_stdout(io.StringIO()) as output:
                exit_code = record_release.main(root)
            after = (root / id_stability.REGISTRY_FILE_NAME).read_text(encoding="utf-8")
        self.assertEqual((exit_code, after), (EXIT_INVALID_DATA, before))
        self.assertIn("released step n 1 is now n 2", output.getvalue())


if __name__ == "__main__":
    unittest.main()
