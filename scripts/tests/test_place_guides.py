import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from place_guides import map_guides_to_places  # noqa: E402


def build_place(place_id, title):
    return {"id": place_id, "title": {"ru": title, "en": title}}


def build_guide_at(guide_id, text):
    return {"id": guide_id, "where": {"ru": text, "en": text}}


class GuidesOfPlaces(unittest.TestCase):
    def map_guides(self, *guides):
        places = [build_place("east", "East County"), build_place("pier", "Pier"), build_place("dock", "Dock")]
        return map_guides_to_places(list(guides), places)

    def test_guide_belongs_to_every_place_its_where_names_by_a_whole_word(self):
        guide_ids = self.map_guides(
            build_guide_at("both", "On the Pier, then in East."), build_guide_at("other", "In Pierville, far Eastern.")
        )
        self.assertEqual(guide_ids, {"east": ["both"], "pier": ["both"], "dock": []})

    def test_river_named_after_a_place_is_not_the_place(self):
        guide_ids = self.map_guides(build_guide_at("swim", "At the mouth of the Dock River."))
        self.assertEqual(guide_ids, {"east": [], "pier": [], "dock": []})

    def test_guide_without_a_place_belongs_nowhere(self):
        self.assertEqual(self.map_guides({"id": "anywhere"}), {"east": [], "pier": [], "dock": []})


if __name__ == "__main__":
    unittest.main()
