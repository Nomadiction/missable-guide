import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import map_layout  # noqa: E402
import region_reference  # noqa: E402
from test_datamodel import build_claim, collect_validation_errors  # noqa: E402
from test_region_reference import build_region, replace_record  # noqa: E402
from test_story_reference import build_chapter  # noqa: E402


def build_cell(region_id, col, row):
    return {"id": region_id, "col": col, "row": row}


def build_town():
    """A county with three regions: two neighbors side by side and a western one, all laid out in two rows."""
    regions = [
        build_region("vice-dale", kind="county"),
        build_region("vice-city", parent="vice-dale", neighbors=["beach"]),
        build_region("beach", parent="vice-dale", neighbors=["vice-city"], direction="east"),
        build_region("hamlet", parent="vice-dale", direction="west"),
    ]
    cells = [
        build_cell("vice-dale", 0, 0),
        build_cell("vice-city", 0, 0),
        build_cell("beach", 1, 0),
        build_cell("hamlet", 0, 1),
    ]
    return regions, cells


def build_compass(direction, probe_position):
    """A county whose grid runs from col 0, row 0 to col 4, row 4, with a probe place given the direction."""
    regions = [
        build_region("vice-dale", kind="county"),
        build_region("north-west", parent="vice-dale"),
        build_region("south-east", parent="vice-dale"),
        build_region("probe", parent="vice-dale", direction=direction),
    ]
    cells = [
        build_cell("vice-dale", 0, 0),
        build_cell("north-west", 0, 0),
        build_cell("south-east", 4, 4),
        build_cell("probe", *probe_position),
    ]
    return regions, cells


# Per direction: a cell of the 5 by 5 compass grid outside the direction's halves, and the halves it misses.
WRONG_SIDES = {
    "north": ((2, 4), ["northern half"]),
    "north_east": ((1, 3), ["northern half", "eastern half"]),
    "east": ((1, 2), ["eastern half"]),
    "south_east": ((1, 1), ["southern half", "eastern half"]),
    "south": ((2, 1), ["southern half"]),
    "south_west": ((3, 1), ["southern half", "western half"]),
    "west": ((3, 2), ["western half"]),
    "north_west": ((3, 3), ["northern half", "western half"]),
}
# Per direction: a cell of the compass grid inside the direction's halves.
RIGHT_SIDES = {
    "north": (2, 1),
    "north_east": (3, 1),
    "east": (3, 2),
    "south_east": (3, 3),
    "south": (2, 3),
    "south_west": (1, 3),
    "west": (1, 2),
    "north_west": (1, 1),
    "center": (1, 3),
}


def collect_layout_errors(regions, cells):
    return collect_validation_errors(
        [build_claim("v")], chapters=[build_chapter("ch1", 1)], regions=regions, map_layout=cells
    )


def replace_cell(cells, region_id, col, row):
    return [build_cell(region_id, col, row) if cell["id"] == region_id else cell for cell in cells]


class MapCells(unittest.TestCase):
    def test_sound_layout_passes(self):
        self.assertEqual(collect_layout_errors(*build_town()), [])

    def test_cell_must_name_a_place(self):
        regions, cells = build_town()
        errors = collect_layout_errors(regions, [*cells, build_cell("atlantis", 2, 0)])
        self.assertIn("map cell atlantis: no place with this id", errors)

    def test_place_whose_name_spoils_is_not_drawn(self):
        regions, cells = build_town()
        regions = [{**region, "spoiler": 2} if region["id"] == "hamlet" else region for region in regions]
        errors = collect_layout_errors(regions, cells)
        self.assertIn("region hamlet: the scheme names every place, so spoiler must be at most 1", errors)
        self.assertNotIn("region hamlet: no cell on the map layout", errors)

    def test_position_must_be_a_whole_number_from_zero(self):
        regions, cells = build_town()
        cells = replace_cell(cells, "hamlet", -1, "two")
        errors = collect_layout_errors(regions, cells)
        self.assertIn("map cell hamlet: col must be a whole number from 0", errors)
        self.assertIn("map cell hamlet: row must be a whole number from 0", errors)

    def test_position_needs_both_keys(self):
        regions, cells = build_town()
        cells = [{"id": "hamlet", "row": 1} if cell["id"] == "hamlet" else cell for cell in cells]
        self.assertIn("map cell hamlet: col must be a whole number from 0", collect_layout_errors(regions, cells))


class MapLayout(unittest.TestCase):
    def test_every_place_needs_a_cell(self):
        regions, cells = build_town()
        errors = collect_layout_errors(regions, [cell for cell in cells if cell["id"] != "hamlet"])
        self.assertIn("region hamlet: no cell on the map layout", errors)

    def test_places_of_one_parent_may_not_share_a_cell(self):
        regions, cells = build_town()
        errors = collect_layout_errors(regions, replace_cell(cells, "hamlet", 1, 0))
        self.assertIn("map cells beach and hamlet share col 1, row 0", errors)

    def test_places_of_different_parents_may_share_a_cell(self):
        regions, cells = build_town()
        self.assertEqual(collect_layout_errors(regions, replace_cell(cells, "vice-dale", 1, 0)), [])

    def test_places_without_a_parent_share_the_state_grid(self):
        regions, cells = build_town()
        regions = [*regions, build_region("kalaga")]
        errors = collect_layout_errors(regions, [*cells, build_cell("kalaga", 0, 0)])
        self.assertIn("map cells vice-dale and kalaga share col 0, row 0", errors)

    def test_neighbors_must_stand_next_to_each_other(self):
        regions, cells = build_town()
        for column, row in ((2, 0), (1, 2)):
            with self.subTest(column=column, row=row):
                errors = collect_layout_errors(regions, replace_cell(cells, "beach", column, row))
                self.assertIn("map cells vice-city and beach: neighbors that do not touch", errors)

    def test_neighbors_may_touch_at_a_corner(self):
        regions, cells = build_town()
        self.assertEqual(collect_layout_errors(regions, replace_cell(cells, "beach", 1, 1)), [])

    def test_direction_needs_its_half_of_the_grid(self):
        for direction, (wrong_position, halves) in WRONG_SIDES.items():
            with self.subTest(direction=direction):
                errors = collect_layout_errors(*build_compass(direction, wrong_position))
                expected = [f"map cell probe: direction {direction} needs the {half} of its parent" for half in halves]
                self.assertEqual(errors, expected)

    def test_direction_passes_in_its_half_of_the_grid(self):
        for direction, right_position in RIGHT_SIDES.items():
            with self.subTest(direction=direction):
                self.assertEqual(collect_layout_errors(*build_compass(direction, right_position)), [])

    def test_middle_of_the_grid_counts_for_both_halves(self):
        for direction in ("north", "south", "west", "east"):
            with self.subTest(direction=direction):
                self.assertEqual(collect_layout_errors(*build_compass(direction, (2, 2))), [])

    def test_direction_that_is_not_a_word_is_left_to_the_place_check(self):
        regions, cells = build_town()
        errors = collect_layout_errors(replace_record(regions, "hamlet", direction=["west"]), cells)
        self.assertTrue(any(error.startswith("region hamlet: direction must be one of") for error in errors), errors)

    def test_every_direction_of_a_place_has_its_halves(self):
        self.assertEqual(set(map_layout.DIRECTION_HALVES), set(region_reference.DIRECTIONS))


if __name__ == "__main__":
    unittest.main()
