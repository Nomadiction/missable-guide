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
from test_region_reference import build_region, replace_record  # noqa: E402


def build_location(location_id, claims=("v",), **extra):
    record = {
        "id": location_id,
        "title": {"ru": location_id, "en": location_id},
        "spoiler": 0,
        "chapter_min": 0,
        "claims": list(claims),
        "layer": "landmark",
        "region": "vice-beach",
        "district": "ocean-beach",
        "landmark_hint": {"ru": "На крыше отеля.", "en": "On the hotel roof."},
        "coord_source": "gtadb-anchor",
        "anchor": "L1",
        "x": 1409.4,
        "y": 2803.2,
    }
    record.update(extra)
    return record


def build_anchor(anchor_id="L1", **extra):
    record = {"id": anchor_id, "name": "Vice Regal Hotel, Washington Beach, Vice Beach", "x": 1409.4, "y": 2803.2}
    record.update(extra)
    return record


def build_places():
    """A region with one district inside it, the places every location points to."""
    return [build_region("vice-beach"), build_region("ocean-beach", kind="district", parent="vice-beach")]


def collect_location_errors(locations, anchors=None):
    anchors = [build_anchor()] if anchors is None else anchors
    return collect_validation_errors(
        [build_claim("v")], regions=build_places(), anchors=anchors, locations=locations
    )


def drop_fields(record, *names):
    return {key: value for key, value in record.items() if key not in names}


class LocationRecords(unittest.TestCase):
    def test_sound_location_passes(self):
        self.assertEqual(collect_location_errors([build_location("roof")]), [])

    def test_layer_must_be_known(self):
        errors = collect_location_errors([build_location("roof", layer="treasure")])
        self.assertIn(
            "location roof: layer must be one of "
            "('stash', 'collectible', 'vehicle', 'garage', 'shop', 'safehouse', 'activity', 'landmark')",
            errors,
        )

    def test_region_must_be_a_known_region(self):
        errors = collect_location_errors([build_location("roof", region="atlantis", district=None)])
        self.assertIn("location roof: region 'atlantis' is not a region", errors)

    def test_region_may_not_be_a_district(self):
        errors = collect_location_errors([build_location("roof", region="ocean-beach", district=None)])
        self.assertIn("location roof: region 'ocean-beach' is not a region", errors)

    def test_district_must_be_a_district_of_its_region(self):
        regions = [*build_places(), build_region("keys"), build_region("islamorada", kind="district", parent="keys")]
        errors = collect_validation_errors(
            [build_claim("v")],
            regions=regions,
            anchors=[build_anchor()],
            locations=[build_location("roof", district="islamorada")],
        )
        self.assertIn("location roof: district 'islamorada' is not a district of 'vice-beach'", errors)

    def test_district_may_be_left_out(self):
        self.assertEqual(collect_location_errors([drop_fields(build_location("roof"), "district")]), [])

    def test_landmark_hint_needs_both_languages(self):
        errors = collect_location_errors([build_location("roof", landmark_hint={"ru": "На крыше."})])
        self.assertIn("location roof: needs landmark_hint.ru and landmark_hint.en", errors)

    def test_coord_source_must_be_known(self):
        errors = collect_location_errors([build_location("roof", coord_source="guess")])
        self.assertIn("location roof: coord_source must be one of ('gtadb-anchor', 'own', 'cross-checked')", errors)

    def test_location_without_coordinates_passes(self):
        location = drop_fields(build_location("roof"), "coord_source", "anchor", "x", "y")
        self.assertEqual(collect_location_errors([location]), [])

    def test_coordinates_need_a_coord_source(self):
        location = drop_fields(build_location("roof"), "coord_source", "anchor")
        self.assertIn("location roof: x and y need coord_source", collect_location_errors([location]))

    def test_coord_source_needs_coordinates(self):
        location = drop_fields(build_location("roof", coord_source="own"), "anchor", "x", "y")
        self.assertIn("location roof: coord_source needs numeric x and y", collect_location_errors([location]))

    def test_gtadb_anchor_must_exist(self):
        errors = collect_location_errors([build_location("roof", anchor="L999")])
        self.assertIn("location roof: unknown anchor 'L999'", errors)

    def test_gtadb_anchor_is_required(self):
        errors = collect_location_errors([drop_fields(build_location("roof"), "anchor")])
        self.assertIn("location roof: coord_source gtadb-anchor needs anchor", errors)

    def test_gtadb_coordinates_must_match_the_anchor(self):
        errors = collect_location_errors([build_location("roof", x=1500.0)])
        self.assertIn("location roof: x and y differ from anchor 'L1'", errors)

    def test_anchor_only_with_gtadb_coordinates(self):
        errors = collect_location_errors([build_location("roof", coord_source="own")])
        self.assertIn("location roof: anchor is only for coord_source gtadb-anchor", errors)

    def test_own_coordinates_need_no_anchor(self):
        location = drop_fields(build_location("roof", coord_source="own", x=1.5, y=2.5), "anchor")
        self.assertEqual(collect_location_errors([location]), [])

    def test_anchor_needs_a_name_and_numeric_coordinates(self):
        errors = collect_location_errors([], anchors=[build_anchor(name="", x="far")])
        self.assertIn("anchor L1: missing name", errors)
        self.assertIn("anchor L1: x and y must be numbers", errors)

    def test_duplicate_location_ids_are_reported(self):
        errors = collect_location_errors([build_location("roof"), build_location("roof")])
        self.assertIn("all.yaml: duplicate location id 'roof'", errors)

    def test_duplicate_anchor_ids_are_reported(self):
        errors = collect_location_errors([], anchors=[build_anchor(), build_anchor()])
        self.assertIn("all.yaml: duplicate anchor id 'L1'", errors)

    def test_topic_may_not_take_the_page_name(self):
        errors = collect_validation_errors([build_claim("v")], topic_id="locations")
        self.assertIn("topic locations: topic id 'locations' is taken by a built manual page", errors)


class LocationPage(unittest.TestCase):
    labels = manual_labels.REFERENCE_LABELS["ru"]

    def build_pages(self, locations, regions=None):
        regions = build_places() if regions is None else regions
        records = {"regions": regions, "anchors": [build_anchor()], "locations": locations}
        with DataDirectory(build_reference_claims(), **records) as root:
            dataset = datamodel.load_dataset(root)
            self.assertEqual(datamodel.validate_dataset(dataset), [])
            pages = dict(manual_reference_pages.render_reference_pages(dataset, "ru"))
            report = build_manual.render_coverage(dataset)
        return pages, report

    def test_location_row_shows_district_hint_and_approximate_coordinates(self):
        page = self.build_pages([build_location("roof")])[0]["locations"]
        self.assertIn(f"## {self.labels['layers']['landmark']}", page.splitlines())
        approximate = self.labels["coordinates_approximate"].format(x=1409, y=2803)
        self.assertEqual(map_rows_by_first_cell(page)["roof"][1:], ["ocean-beach", "На крыше отеля.", approximate])

    def test_own_coordinates_are_not_marked_approximate(self):
        location = drop_fields(build_location("roof", coord_source="own", x=10.4, y=20.6), "anchor")
        page = self.build_pages([location])[0]["locations"]
        exact = self.labels["coordinates_exact"].format(x=10, y=21)
        self.assertEqual(map_rows_by_first_cell(page)["roof"][3], exact)

    def test_location_without_coordinates_has_an_empty_cell(self):
        location = drop_fields(build_location("roof"), "coord_source", "anchor", "x", "y")
        page = self.build_pages([location])[0]["locations"]
        self.assertEqual(map_rows_by_first_cell(page)["roof"][3], "")

    def test_region_stands_in_when_there_is_no_district(self):
        page = self.build_pages([drop_fields(build_location("roof"), "district")])[0]["locations"]
        self.assertEqual(map_rows_by_first_cell(page)["roof"][1], "vice-beach")

    def test_hidden_district_is_not_named(self):
        regions = replace_record(build_places(), "ocean-beach", claims=["v", "u"])
        page = self.build_pages([build_location("roof")], regions=regions)[0]["locations"]
        self.assertEqual(map_rows_by_first_cell(page)["roof"][1], "vice-beach")

    def test_layers_follow_their_fixed_order(self):
        locations = [build_location("tower"), build_location("bag", layer="stash")]
        lines = self.build_pages(locations)[0]["locations"].splitlines()
        stash = lines.index(f"## {self.labels['layers']['stash']}")
        landmark = lines.index(f"## {self.labels['layers']['landmark']}")
        self.assertLess(stash, landmark)

    def test_gtadb_attribution_follows_anchored_coordinates(self):
        page = self.build_pages([build_location("roof")])[0]["locations"]
        self.assertIn(self.labels["gtadb_attribution"], page)

    def test_no_gtadb_attribution_without_anchored_coordinates(self):
        location = drop_fields(build_location("roof"), "coord_source", "anchor", "x", "y")
        page = self.build_pages([location])[0]["locations"]
        self.assertNotIn(self.labels["gtadb_attribution"], page)

    def test_disputed_location_is_marked(self):
        page = self.build_pages([build_location("roof", claims=["v", "d"])])[0]["locations"]
        self.assertIn(f"roof {self.labels['caveat_mark']}", map_rows_by_first_cell(page))

    def test_no_page_without_locations(self):
        with DataDirectory(build_reference_claims()) as root:
            pages = dict(manual_reference_pages.render_reference_pages(datamodel.load_dataset(root), "ru"))
        self.assertNotIn("locations", pages)

    def test_coverage_counts_locations(self):
        report = self.build_pages([build_location("roof"), build_location("hidden", claims=["v", "u"])])[1]
        self.assertIn(f"| {self.labels['locations_title']} | 1 | 0 | 1 |", report)
        self.assertIn("- `hidden` (locations)", report)


if __name__ == "__main__":
    unittest.main()
