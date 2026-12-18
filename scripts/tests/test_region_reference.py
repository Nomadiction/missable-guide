import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import build_manual  # noqa: E402
import datamodel  # noqa: E402
import manual_labels  # noqa: E402
import manual_reference_pages  # noqa: E402
from markdown_table import map_rows_by_first_cell  # noqa: E402
from test_datamodel import DataDirectory, build_claim, build_reference_claims, collect_validation_errors  # noqa: E402
from test_story_reference import build_chapter  # noqa: E402


def build_region(region_id, kind="region", claims=("v",), **extra):
    record = {
        "id": region_id,
        "title": {"ru": region_id, "en": region_id},
        "spoiler": 0,
        "chapter_min": 0,
        "claims": list(claims),
        "kind": kind,
    }
    record.update(extra)
    return record


def build_state():
    """A county with two bordering regions and a district inside one of them.

    The regions are listed west to east, so the one-row map layout of DataDirectory puts vice-city in the eastern
    half its direction needs.
    """
    return [
        build_region("vice-dale", kind="county"),
        build_region("keys", parent="vice-dale", neighbors=["vice-city"], direction="south"),
        build_region("vice-city", parent="vice-dale", neighbors=["keys"], direction="south_east", first_chapter="ch1"),
        build_region("ocean-beach", kind="district", parent="vice-city"),
    ]


def collect_region_errors(regions):
    return collect_validation_errors([build_claim("v")], chapters=[build_chapter("ch1", 1)], regions=regions)


def replace_record(records, record_id, **fields):
    return [{**record, **fields} if record["id"] == record_id else record for record in records]


class RegionRecords(unittest.TestCase):
    def test_sound_state_passes(self):
        self.assertEqual(collect_region_errors(build_state()), [])

    def test_kind_must_be_known(self):
        errors = collect_region_errors([build_region("island", kind="island")])
        self.assertIn("region island: kind must be one of ('county', 'region', 'district')", errors)

    def test_county_has_no_parent(self):
        regions = [*build_state(), build_region("north", kind="county", parent="vice-dale")]
        self.assertIn("region north: a county has no parent", collect_region_errors(regions))

    def test_region_parent_must_be_a_county(self):
        regions = replace_record(build_state(), "keys", parent="vice-city")
        self.assertIn("region keys: parent 'vice-city' is not a county", collect_region_errors(regions))

    def test_region_may_have_no_county(self):
        regions = [build_region("kalaga")]
        self.assertEqual(collect_region_errors(regions), [])

    def test_district_needs_a_parent(self):
        regions = [build_region("ocean-beach", kind="district")]
        self.assertIn("region ocean-beach: a district needs parent", collect_region_errors(regions))

    def test_district_parent_must_be_a_region(self):
        regions = replace_record(build_state(), "ocean-beach", parent="vice-dale")
        self.assertIn("region ocean-beach: parent 'vice-dale' is not a region", collect_region_errors(regions))

    def test_neighbor_must_exist(self):
        regions = replace_record(build_state(), "keys", neighbors=["vice-city", "atlantis"])
        self.assertIn("region keys: unknown neighbor 'atlantis'", collect_region_errors(regions))

    def test_neighbor_must_be_of_the_same_kind(self):
        regions = replace_record(build_state(), "ocean-beach", neighbors=["keys"])
        self.assertIn("region ocean-beach: neighbor 'keys' is not a district", collect_region_errors(regions))

    def test_neighbor_must_list_the_record_back(self):
        regions = replace_record(build_state(), "keys", neighbors=[])
        errors = collect_region_errors(regions)
        self.assertIn("region vice-city: neighbor 'keys' does not list it back", errors)

    def test_neighbors_that_are_not_a_list_list_nobody_back(self):
        regions = replace_record(build_state(), "vice-city", neighbors="keys")
        self.assertIn("region keys: neighbor 'vice-city' does not list it back", collect_region_errors(regions))

    def test_record_is_not_its_own_neighbor(self):
        regions = replace_record(build_state(), "keys", neighbors=["vice-city", "keys"])
        self.assertIn("region keys: lists itself as a neighbor", collect_region_errors(regions))

    def test_direction_must_be_known(self):
        regions = replace_record(build_state(), "keys", direction="down")
        errors = collect_region_errors(regions)
        self.assertTrue(any(error.startswith("region keys: direction must be one of") for error in errors), errors)

    def test_first_chapter_must_exist(self):
        regions = replace_record(build_state(), "keys", first_chapter="ch9")
        self.assertIn("region keys: unknown chapter 'ch9' in first_chapter", collect_region_errors(regions))

    def test_topic_may_not_take_the_page_name(self):
        errors = collect_validation_errors([build_claim("v")], topic_id="regions")
        self.assertIn("topic regions: topic id 'regions' is taken by a built manual page", errors)


class RegionPage(unittest.TestCase):
    labels = manual_labels.REFERENCE_LABELS["ru"]

    def build_pages(self, regions):
        with DataDirectory(build_reference_claims(), chapters=[build_chapter("ch1", 1)], regions=regions) as root:
            dataset = datamodel.load_dataset(root)
            self.assertEqual(datamodel.validate_dataset(dataset), [])
            pages = dict(manual_reference_pages.render_reference_pages(dataset, "ru"))
            report = build_manual.render_coverage(dataset)
        return pages, report

    def test_regions_sit_under_their_county_with_side_neighbors_and_chapter(self):
        page = self.build_pages(build_state())[0]["regions"]
        self.assertIn("## vice-dale", page.splitlines())
        rows = map_rows_by_first_cell(page)
        self.assertEqual(rows["vice-city"][1:], [self.labels["directions"]["south_east"], "keys", "Глава 1"])
        self.assertEqual(rows["keys"][1:], [self.labels["directions"]["south"], "vice-city", ""])

    def test_counties_get_their_own_table_even_without_regions(self):
        # Listed west to east, so the one-row map layout of DataDirectory puts vice-dale in its eastern half.
        regions = [
            build_region("leonard", kind="county", neighbors=["vice-dale"]),
            build_region("vice-dale", kind="county", neighbors=["leonard"], direction="south_east"),
        ]
        page = self.build_pages(regions)[0]["regions"]
        self.assertIn(f"## {self.labels['counties']}", page.splitlines())
        rows = map_rows_by_first_cell(page)
        self.assertEqual(rows["vice-dale"][1:3], [self.labels["directions"]["south_east"], "leonard"])
        self.assertEqual(rows["leonard"][1:3], ["", "vice-dale"])

    def test_districts_get_a_section_of_their_region(self):
        page = self.build_pages(build_state())[0]["regions"]
        self.assertIn(f"## {self.labels['districts_of'].format(region='vice-city')}", page.splitlines())
        self.assertIn("ocean-beach", map_rows_by_first_cell(page))

    def test_region_without_a_shown_county_goes_to_its_own_section(self):
        regions = [build_region("kalaga"), build_region("hidden-county", kind="county", claims=("v", "u"))]
        regions.append(build_region("keys", parent="hidden-county"))
        page = self.build_pages(regions)[0]["regions"]
        self.assertIn(f"## {self.labels['regions_without_county']}", page.splitlines())
        self.assertNotIn("hidden-county", page)
        self.assertIn("kalaga", map_rows_by_first_cell(page))
        self.assertIn("keys", map_rows_by_first_cell(page))

    def test_county_without_shown_regions_gets_no_section(self):
        regions = [build_region("empty-county", kind="county"), build_region("kalaga")]
        page = self.build_pages(regions)[0]["regions"]
        self.assertNotIn("## empty-county", page.splitlines())

    def test_hidden_neighbor_is_not_named(self):
        regions = replace_record(build_state(), "keys", claims=["v", "u"])
        pages, report = self.build_pages(regions)
        self.assertEqual(map_rows_by_first_cell(pages["regions"])["vice-city"][2], "")
        self.assertIn("- `keys` (regions)", report)

    def test_disputed_region_is_marked(self):
        regions = replace_record(build_state(), "keys", claims=["v", "d"])
        rows = map_rows_by_first_cell(self.build_pages(regions)[0]["regions"])
        self.assertIn(f"keys {self.labels['caveat_mark']}", rows)

    def test_no_page_without_regions(self):
        with DataDirectory(build_reference_claims()) as root:
            pages = dict(manual_reference_pages.render_reference_pages(datamodel.load_dataset(root), "ru"))
        self.assertNotIn("regions", pages)

    def test_coverage_counts_regions(self):
        report = self.build_pages(build_state())[1]
        self.assertIn(f"| {self.labels['regions_title']} | 4 | 0 | 0 |", report)


if __name__ == "__main__":
    unittest.main()
