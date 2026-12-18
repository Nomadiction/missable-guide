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
from test_location_reference import build_anchor, build_location, build_places  # noqa: E402
from test_story_reference import build_chapter  # noqa: E402


def build_vehicle(vehicle_id, claims=("v",), **extra):
    record = {
        "id": vehicle_id,
        "title": {"ru": vehicle_id, "en": vehicle_id},
        "spoiler": 1,
        "chapter_min": 1,
        "claims": list(claims),
        "manufacturer": "Pegassi",
        "model": "Toros",
        "type": "car",
        "unique": False,
        "registrable": True,
    }
    record.update(extra)
    return record


def build_chapters():
    return [build_chapter("ch1", 1), build_chapter("ch2", 2)]


def collect_vehicle_errors(vehicles):
    return collect_validation_errors([build_claim("v")], chapters=build_chapters(), vehicles=vehicles)


class VehicleRecords(unittest.TestCase):
    def test_sound_vehicle_passes(self):
        vehicle = build_vehicle("toros", registration_price=0, edition="ultimate", available_from="ch1")
        self.assertEqual(collect_vehicle_errors([vehicle]), [])

    def test_title_needs_both_languages(self):
        errors = collect_vehicle_errors([build_vehicle("toros", title={"en": "Toros"})])
        self.assertIn("vehicle toros: needs title.ru and title.en", errors)

    def test_model_is_required(self):
        errors = collect_vehicle_errors([build_vehicle("toros", model=None)])
        self.assertIn("vehicle toros: missing model", errors)

    def test_manufacturer_may_be_left_out(self):
        vehicle = {key: value for key, value in build_vehicle("cheetah").items() if key != "manufacturer"}
        self.assertEqual(collect_vehicle_errors([vehicle]), [])

    def test_manufacturer_may_not_be_empty(self):
        errors = collect_vehicle_errors([build_vehicle("toros", manufacturer="")])
        self.assertIn("vehicle toros: manufacturer must not be empty", errors)

    def test_type_must_be_known(self):
        errors = collect_vehicle_errors([build_vehicle("toros", type="tank")])
        self.assertIn(
            "vehicle toros: type must be one of "
            "('car', 'motorcycle', 'bicycle', 'boat', 'jetski', 'plane', 'helicopter')",
            errors,
        )

    def test_unique_and_registrable_must_be_true_or_false(self):
        errors = collect_vehicle_errors([build_vehicle("toros", unique="yes", registrable=None)])
        self.assertIn("vehicle toros: unique must be true or false", errors)
        self.assertIn("vehicle toros: registrable must be true or false", errors)

    def test_registration_price_must_be_a_whole_number_of_dollars(self):
        for price in (-1, 11600.5, "11600", True):
            with self.subTest(price=price):
                errors = collect_vehicle_errors([build_vehicle("toros", registration_price=price)])
                self.assertIn("vehicle toros: registration_price must be a whole number of dollars", errors)

    def test_registration_price_needs_a_registrable_vehicle(self):
        errors = collect_vehicle_errors([build_vehicle("dodo", registrable=False, registration_price=0)])
        self.assertIn("vehicle dodo: registration_price needs registrable: true", errors)

    def test_edition_must_be_known(self):
        errors = collect_vehicle_errors([build_vehicle("toros", edition="deluxe")])
        self.assertIn("vehicle toros: edition must be one of ('ultimate', 'preorder', 'gta_plus')", errors)

    def test_available_chapters_must_be_known(self):
        errors = collect_vehicle_errors([build_vehicle("toros", available_from="ch9", available_until="ch8")])
        self.assertIn("vehicle toros: unknown chapter 'ch9' in available_from", errors)
        self.assertIn("vehicle toros: unknown chapter 'ch8' in available_until", errors)

    def test_available_until_may_not_come_before_available_from(self):
        errors = collect_vehicle_errors([build_vehicle("toros", available_from="ch2", available_until="ch1")])
        self.assertIn("vehicle toros: available_until comes before available_from", errors)

    def test_vehicle_may_be_available_within_one_chapter(self):
        vehicle = build_vehicle("enduro", available_from="ch1", available_until="ch1")
        self.assertEqual(collect_vehicle_errors([vehicle]), [])

    def test_topic_may_not_take_the_page_name(self):
        errors = collect_validation_errors([build_claim("v")], topic_id="vehicle-list")
        self.assertIn("topic vehicle-list: topic id 'vehicle-list' is taken by a built manual page", errors)


def collect_point_errors(locations):
    return collect_validation_errors(
        [build_claim("v")],
        vehicles=[build_vehicle("toros")],
        regions=build_places(),
        anchors=[build_anchor()],
        locations=locations,
    )


class VehiclePoints(unittest.TestCase):
    def test_point_of_a_known_vehicle_passes(self):
        point = build_location("toros-spot", layer="vehicle", vehicle="toros")
        self.assertEqual(collect_point_errors([point]), [])

    def test_vehicle_point_needs_its_vehicle(self):
        errors = collect_point_errors([build_location("toros-spot", layer="vehicle")])
        self.assertIn("location toros-spot: layer vehicle needs vehicle", errors)

    def test_vehicle_must_be_known(self):
        errors = collect_point_errors([build_location("toros-spot", layer="vehicle", vehicle="tank")])
        self.assertIn("location toros-spot: unknown vehicle 'tank'", errors)

    def test_vehicle_only_on_its_layer(self):
        errors = collect_point_errors([build_location("roof", vehicle="toros")])
        self.assertIn("location roof: vehicle is only for layer vehicle", errors)


class VehiclePage(unittest.TestCase):
    labels = manual_labels.REFERENCE_LABELS["ru"]

    def build_pages(self, vehicles, locations=()):
        records = {
            "chapters": build_chapters(),
            "vehicles": vehicles,
            "regions": build_places(),
            "anchors": [build_anchor()],
            "locations": list(locations),
        }
        with DataDirectory(build_reference_claims(), **records) as root:
            dataset = datamodel.load_dataset(root)
            self.assertEqual(datamodel.validate_dataset(dataset), [])
            pages = dict(manual_reference_pages.render_reference_pages(dataset, "ru"))
            report = build_manual.render_coverage(dataset)
        return pages, report

    def test_vehicle_row_shows_type_place_chapters_price_and_edition(self):
        vehicle = build_vehicle(
            "toros", registration_price=11600, edition="ultimate", available_from="ch1", available_until="ch2"
        )
        point = build_location("toros-spot", layer="vehicle", vehicle="toros")
        page = self.build_pages([vehicle], locations=[point])[0]["vehicle-list"]
        availability = " ".join(
            [
                self.labels["available_from"].format(number=1),
                self.labels["available_until"].format(number=2),
            ]
        )
        expected = [
            self.labels["vehicle_types"]["car"],
            "ocean-beach",
            availability,
            self.labels["registration_price"].format(price=11600),
            self.labels["editions"]["ultimate"],
        ]
        self.assertEqual(map_rows_by_first_cell(page)["toros"][1:], expected)

    def test_free_registration_says_free(self):
        page = self.build_pages([build_vehicle("tulip", registration_price=0)])[0]["vehicle-list"]
        self.assertEqual(map_rows_by_first_cell(page)["tulip"][4], self.labels["registration_free"])

    def test_unknown_price_says_so(self):
        page = self.build_pages([build_vehicle("toros")])[0]["vehicle-list"]
        self.assertEqual(map_rows_by_first_cell(page)["toros"][4], self.labels["registration_price_unknown"])

    def test_vehicle_that_cannot_be_registered_says_so(self):
        page = self.build_pages([build_vehicle("dodo", type="plane", registrable=False)])[0]["vehicle-list"]
        self.assertEqual(map_rows_by_first_cell(page)["dodo"][4], self.labels["not_registrable"])

    def test_vehicle_without_edition_is_in_every_edition(self):
        page = self.build_pages([build_vehicle("toros")])[0]["vehicle-list"]
        self.assertEqual(map_rows_by_first_cell(page)["toros"][5], self.labels["any_edition"])

    def test_hidden_point_does_not_name_its_place(self):
        point = build_location("toros-spot", layer="vehicle", vehicle="toros", claims=["v", "u"])
        page = self.build_pages([build_vehicle("toros")], locations=[point])[0]["vehicle-list"]
        self.assertEqual(map_rows_by_first_cell(page)["toros"][2], "")

    def test_disputed_vehicle_is_marked(self):
        page = self.build_pages([build_vehicle("toros", claims=["v", "d"])])[0]["vehicle-list"]
        self.assertIn(f"toros {self.labels['caveat_mark']}", map_rows_by_first_cell(page))

    def test_no_page_without_vehicles(self):
        with DataDirectory(build_reference_claims()) as root:
            pages = dict(manual_reference_pages.render_reference_pages(datamodel.load_dataset(root), "ru"))
        self.assertNotIn("vehicle-list", pages)

    def test_coverage_counts_vehicles(self):
        report = self.build_pages([build_vehicle("toros"), build_vehicle("hidden", claims=["v", "u"])])[1]
        self.assertIn(f"| {self.labels['vehicle-list_title']} | 1 | 0 | 1 |", report)
        self.assertIn("- `hidden` (vehicle-list)", report)

    def test_point_names_its_vehicle_on_the_locations_page(self):
        point = build_location("toros-spot", layer="vehicle", vehicle="toros")
        page = self.build_pages([build_vehicle("toros")], locations=[point])[0]["locations"]
        self.assertIn("| toros-spot | ocean-beach | toros |", page)


if __name__ == "__main__":
    unittest.main()
