import re
import sys
import unittest
import xml.etree.ElementTree as ElementTree
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import map_scheme_svg  # noqa: E402
from test_region_reference import build_region  # noqa: E402

SVG_NAMESPACE = {"svg": "http://www.w3.org/2000/svg"}


def build_regions(*regions):
    return {region["id"]: region for region in regions}


def read_tile_corner(svg, place_id):
    root = ElementTree.fromstring(svg)
    tile = root.find(f"svg:g[@data-place='{place_id}']/svg:rect", SVG_NAMESPACE)
    return int(tile.get("x")), int(tile.get("y"))


def read_view_box(svg):
    return [int(number) for number in re.search(r'viewBox="([^"]+)"', svg).group(1).split()]


class GridDrawing(unittest.TestCase):
    def setUp(self):
        self.regions = build_regions(
            build_region("vice-dale", kind="county"),
            build_region("vice-city", parent="vice-dale"),
            build_region("hamlet", parent="vice-dale"),
        )

    def test_tile_stands_at_its_column_and_row(self):
        svg = map_scheme_svg.render_grid_svg(
            [{"id": "vice-city", "col": 0, "row": 0}, {"id": "hamlet", "col": 1, "row": 2}], self.regions, "en"
        )
        first_x, first_y = read_tile_corner(svg, "vice-city")
        second_x, second_y = read_tile_corner(svg, "hamlet")
        self.assertEqual(second_x - first_x, map_scheme_svg.TILE_WIDTH + map_scheme_svg.TILE_GAP)
        self.assertEqual(second_y - first_y, 2 * (map_scheme_svg.TILE_HEIGHT + map_scheme_svg.TILE_GAP))

    def test_drawing_ends_one_gap_after_the_farthest_tile(self):
        svg = map_scheme_svg.render_grid_svg(
            [{"id": "vice-city", "col": 0, "row": 0}, {"id": "hamlet", "col": 1, "row": 2}], self.regions, "en"
        )
        x, y = read_tile_corner(svg, "hamlet")
        gap = map_scheme_svg.TILE_GAP
        self.assertEqual(read_view_box(svg), [0, 0, x + map_scheme_svg.TILE_WIDTH + gap,
                                              y + map_scheme_svg.TILE_HEIGHT + gap])

    def test_label_is_the_title_in_the_drawing_language_escaped_for_xml(self):
        regions = build_regions(build_region("bay", title={"ru": "Залив & Co", "en": "Bait & Tackle"}))
        labels = {}
        for lang in ("ru", "en"):
            svg = map_scheme_svg.render_grid_svg([{"id": "bay", "col": 0, "row": 0}], regions, lang)
            root = ElementTree.fromstring(svg)
            labels[lang] = root.find("svg:g/svg:text", SVG_NAMESPACE).text
        self.assertEqual(labels, {"ru": "Залив & Co", "en": "Bait & Tackle"})

    def test_label_is_centred_on_its_tile(self):
        svg = map_scheme_svg.render_grid_svg([{"id": "hamlet", "col": 1, "row": 0}], self.regions, "en")
        tile = ElementTree.fromstring(svg).find("svg:g", SVG_NAMESPACE)
        rect, text = tile.find("svg:rect", SVG_NAMESPACE), tile.find("svg:text", SVG_NAMESPACE)
        self.assertEqual(int(text.get("x")), int(rect.get("x")) + map_scheme_svg.TILE_WIDTH // 2)
        self.assertEqual(ElementTree.fromstring(svg).get("text-anchor"), "middle")
        baseline = int(rect.get("y")) + map_scheme_svg.TILE_HEIGHT // 2 + map_scheme_svg.LABEL_BASELINE_SHIFT
        self.assertEqual(int(text.get("y")), baseline)
        self.assertGreater(map_scheme_svg.LABEL_BASELINE_SHIFT, 0)

    def test_drawing_takes_its_colour_from_the_app_theme(self):
        svg = map_scheme_svg.render_grid_svg([{"id": "hamlet", "col": 0, "row": 0}], self.regions, "en")
        tile = ElementTree.fromstring(svg).find("svg:g", SVG_NAMESPACE)
        self.assertEqual(tile.find("svg:rect", SVG_NAMESPACE).get("stroke"), "currentColor")
        self.assertEqual(tile.find("svg:rect", SVG_NAMESPACE).get("fill"), "none")
        self.assertEqual(tile.find("svg:text", SVG_NAMESPACE).get("fill"), "currentColor")
        self.assertNotIn("#", svg)


    def test_tile_carries_the_style_hook_and_label_size_of_the_app(self):
        svg = map_scheme_svg.render_grid_svg([{"id": "hamlet", "col": 0, "row": 0}], self.regions, "en")
        root = ElementTree.fromstring(svg)
        self.assertEqual(root.find("svg:g", SVG_NAMESPACE).get("class"), "place")
        self.assertEqual(root.get("font-size"), str(map_scheme_svg.LABEL_FONT_SIZE))


class GridGrouping(unittest.TestCase):
    def test_places_group_by_parent_and_places_without_one_share_the_state_grid(self):
        regions = build_regions(
            build_region("vice-dale", kind="county"),
            build_region("vespucci", kind="region"),
            build_region("vice-city", parent="vice-dale"),
        )
        cells = [{"id": place_id, "col": 0, "row": 0} for place_id in ("vice-city", "vice-dale", "vespucci")]
        grids = map_scheme_svg.group_cells_by_grid(cells, regions)
        self.assertEqual([(grid_id, [cell["id"] for cell in grid]) for grid_id, grid in grids.items()],
                         [("state", ["vice-dale", "vespucci"]), ("vice-dale", ["vice-city"])])


if __name__ == "__main__":
    unittest.main()
