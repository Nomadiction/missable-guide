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
from test_region_reference import replace_record  # noqa: E402
from test_story_reference import build_chapter  # noqa: E402


def build_collectible(collectible_id, kind="category", claims=("v",), **extra):
    record = {
        "id": collectible_id,
        "title": {"ru": collectible_id, "en": collectible_id},
        "spoiler": 1,
        "chapter_min": 1,
        "claims": list(claims),
        "kind": kind,
        "total": 30,
    }
    record.update(extra)
    return record


def build_card_sets():
    """A category of 30 cards split into two sets of 12 and 18."""
    return [
        build_collectible("cards", required_for_100=24, progress_path=["Progress", "Collections", "Cards"]),
        build_collectible("wrestling", kind="set", parent="cards", total=12),
        build_collectible("dancers", kind="set", parent="cards", total=18),
    ]


def drop_required(collectible):
    return {key: value for key, value in collectible.items() if key != "required_for_100"}


def collect_collectible_errors(collectibles):
    return collect_validation_errors(
        [build_claim("v")], chapters=[build_chapter("ch1", 1)], collectibles=collectibles
    )


class CollectibleRecords(unittest.TestCase):
    def test_sound_category_with_sets_passes(self):
        self.assertEqual(collect_collectible_errors(build_card_sets()), [])

    def test_kind_must_be_known(self):
        errors = collect_collectible_errors([build_collectible("cards", kind="pile")])
        self.assertIn("collectible cards: kind must be one of ('category', 'set')", errors)

    def test_title_needs_both_languages(self):
        errors = collect_collectible_errors([build_collectible("cards", title={"ru": "Карты"})])
        self.assertIn("collectible cards: needs title.ru and title.en", errors)

    def test_set_needs_parent(self):
        errors = collect_collectible_errors([build_collectible("cards"), build_collectible("wrestling", kind="set")])
        self.assertIn("collectible wrestling: a set needs parent", errors)

    def test_parent_must_be_a_category(self):
        collectibles = replace_record(build_card_sets(), "dancers", parent="wrestling")
        errors = collect_collectible_errors(collectibles)
        self.assertIn("collectible dancers: parent 'wrestling' is not a category", errors)

    def test_category_has_no_parent(self):
        errors = collect_collectible_errors([build_collectible("cards", parent="cards")])
        self.assertIn("collectible cards: a category has no parent", errors)

    def test_total_must_be_a_positive_whole_number(self):
        for total in (0, -3, 2.5, "30", True):
            with self.subTest(total=total):
                errors = collect_collectible_errors([build_collectible("cards", total=total)])
                self.assertIn("collectible cards: total must be a positive whole number", errors)

    def test_required_for_100_must_be_a_positive_whole_number(self):
        errors = collect_collectible_errors([build_collectible("cards", required_for_100=0)])
        self.assertIn("collectible cards: required_for_100 must be a positive whole number", errors)

    def test_required_for_100_may_equal_the_total(self):
        self.assertEqual(collect_collectible_errors([build_collectible("cards", required_for_100=30)]), [])

    def test_required_for_100_may_not_exceed_the_total(self):
        errors = collect_collectible_errors([build_collectible("cards", required_for_100=31)])
        self.assertIn("collectible cards: required_for_100 is above total", errors)

    def test_category_may_count_full_sets_for_100_percent(self):
        collectibles = replace_record(build_card_sets(), "cards", required_sets=2)
        self.assertEqual(collect_collectible_errors([drop_required(collectibles[0]), *collectibles[1:]]), [])

    def test_required_sets_may_not_exceed_the_sets(self):
        cards = drop_required({**build_card_sets()[0], "required_sets": 3})
        errors = collect_collectible_errors([cards, *build_card_sets()[1:]])
        self.assertIn("collectible cards: required_sets is above the 2 sets", errors)

    def test_required_sets_needs_sets(self):
        errors = collect_collectible_errors([build_collectible("flamingos", required_sets=1)])
        self.assertIn("collectible flamingos: required_sets needs sets", errors)

    def test_required_sets_must_be_a_positive_whole_number(self):
        cards = drop_required({**build_card_sets()[0], "required_sets": 0})
        errors = collect_collectible_errors([cards, *build_card_sets()[1:]])
        self.assertIn("collectible cards: required_sets must be a positive whole number", errors)

    def test_required_sets_and_items_exclude_each_other(self):
        cards = {**build_card_sets()[0], "required_sets": 1}
        errors = collect_collectible_errors([cards, *build_card_sets()[1:]])
        self.assertIn("collectible cards: required_for_100 and required_sets exclude each other", errors)

    def test_progress_path_must_list_menu_items(self):
        errors = collect_collectible_errors([build_collectible("cards", progress_path=["Progress", ""])])
        self.assertIn("collectible cards: progress_path must be a non-empty list of menu items", errors)

    def test_available_from_must_be_a_known_chapter(self):
        errors = collect_collectible_errors([build_collectible("cards", available_from="ch9")])
        self.assertIn("collectible cards: unknown chapter 'ch9' in available_from", errors)

    def test_missable_must_be_true_or_false(self):
        errors = collect_collectible_errors([build_collectible("cards", missable="maybe")])
        self.assertIn("collectible cards: missable must be true or false", errors)

    def test_reward_needs_both_languages(self):
        errors = collect_collectible_errors([build_collectible("cards", reward={"ru": "Трофей"})])
        self.assertIn("collectible cards: needs reward.ru and reward.en", errors)

    def test_set_totals_must_add_up_to_the_category_total(self):
        collectibles = replace_record(build_card_sets(), "dancers", total=17)
        errors = collect_collectible_errors(collectibles)
        self.assertIn("collectible cards: sets add up to 29, total is 30", errors)

    def test_category_without_sets_needs_no_sum(self):
        self.assertEqual(collect_collectible_errors([build_collectible("flamingos", total=125)]), [])

    def test_topic_may_not_take_the_page_name(self):
        errors = collect_validation_errors([build_claim("v")], topic_id="collectibles")
        self.assertIn("topic collectibles: topic id 'collectibles' is taken by a built manual page", errors)


def collect_point_errors(locations):
    return collect_validation_errors(
        [build_claim("v")],
        collectibles=[build_collectible("cards")],
        regions=build_places(),
        anchors=[build_anchor()],
        locations=locations,
    )


class CollectiblePoints(unittest.TestCase):
    def test_point_of_a_known_collectible_passes(self):
        point = build_location("card-1", layer="collectible", collectible="cards", number=30)
        self.assertEqual(collect_point_errors([point]), [])

    def test_collectible_point_needs_its_collectible(self):
        errors = collect_point_errors([build_location("card-1", layer="collectible")])
        self.assertIn("location card-1: layer collectible needs collectible", errors)

    def test_collectible_must_be_known(self):
        errors = collect_point_errors([build_location("card-1", layer="collectible", collectible="coins")])
        self.assertIn("location card-1: unknown collectible 'coins'", errors)

    def test_collectible_only_on_its_layer(self):
        errors = collect_point_errors([build_location("roof", collectible="cards")])
        self.assertIn("location roof: collectible is only for layer collectible", errors)

    def test_number_must_be_a_positive_whole_number(self):
        point = build_location("card-1", layer="collectible", collectible="cards", number=0)
        self.assertIn("location card-1: number must be a positive whole number", collect_point_errors([point]))

    def test_number_may_not_exceed_the_total(self):
        point = build_location("card-1", layer="collectible", collectible="cards", number=31)
        self.assertIn("location card-1: number 31 is above the total of 'cards'", collect_point_errors([point]))

    def test_number_only_on_collectible_points(self):
        errors = collect_point_errors([build_location("roof", number=1)])
        self.assertIn("location roof: number is only for layer collectible", errors)


class CollectiblePage(unittest.TestCase):
    labels = manual_labels.REFERENCE_LABELS["ru"]

    def build_pages(self, collectibles, locations=()):
        records = {
            "chapters": [build_chapter("ch1", 1)],
            "collectibles": collectibles,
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

    def test_category_row_shows_counts_chapter_missable_reward_menu_and_points(self):
        cards = build_card_sets()[0]
        cards.update(available_from="ch1", missable=True, reward={"ru": "Трофей", "en": "Trophy"})
        point = build_location("card-1", layer="collectible", collectible="cards")
        page = self.build_pages([cards], locations=[point])[0]["collectibles"]
        row = map_rows_by_first_cell(page)["cards"]
        chapter = self.labels["chapter_number"].format(number=1)
        self.assertEqual(row[1:], ["30", "24", chapter, self.labels["yes"], "Трофей", "Progress > Collections > Cards", "1"])

    def test_category_outside_100_percent_says_so(self):
        page = self.build_pages([build_collectible("murals", total=5)])[0]["collectibles"]
        self.assertEqual(map_rows_by_first_cell(page)["murals"][2], self.labels["not_in_completion"])

    def test_full_sets_for_100_percent_are_named_as_sets(self):
        cards = drop_required({**build_card_sets()[0], "required_sets": 2})
        page = self.build_pages([cards, *build_card_sets()[1:]])[0]["collectibles"]
        self.assertEqual(map_rows_by_first_cell(page)["cards"][2], self.labels["required_sets"].format(count=2))

    def test_unknown_missable_says_no_data(self):
        page = self.build_pages([build_collectible("murals")])[0]["collectibles"]
        self.assertEqual(map_rows_by_first_cell(page)["murals"][4], self.labels["missable_unknown"])

    def test_sets_are_listed_under_their_category(self):
        lines = self.build_pages(build_card_sets())[0]["collectibles"].splitlines()
        heading = lines.index(f"## {self.labels['sets_of'].format(category='cards')}")
        self.assertLess(heading, lines.index("| wrestling | 12 | 0 |"))

    def test_sets_of_a_hidden_category_do_not_name_it(self):
        collectibles = replace_record(build_card_sets(), "cards", claims=["v", "u"])
        page = self.build_pages(collectibles)[0]["collectibles"]
        self.assertIn(f"## {self.labels['sets_without_category']}", page)
        self.assertNotIn("cards", page)

    def test_hidden_point_is_not_counted(self):
        points = [
            build_location("card-1", layer="collectible", collectible="cards"),
            build_location("card-2", layer="collectible", collectible="cards", claims=["v", "u"]),
        ]
        page = self.build_pages([build_collectible("cards")], locations=points)[0]["collectibles"]
        self.assertEqual(map_rows_by_first_cell(page)["cards"][7], "1")

    def test_category_counts_the_points_of_its_sets(self):
        points = [
            build_location("card-1", layer="collectible", collectible="cards"),
            build_location("card-2", layer="collectible", collectible="wrestling"),
        ]
        page = self.build_pages(build_card_sets(), locations=points)[0]["collectibles"]
        self.assertEqual(map_rows_by_first_cell(page)["cards"][7], "2")
        self.assertEqual(map_rows_by_first_cell(page)["wrestling"][2], "1")

    def test_disputed_collectible_is_marked(self):
        page = self.build_pages([build_collectible("cards", claims=["v", "d"])])[0]["collectibles"]
        self.assertIn(f"cards {self.labels['caveat_mark']}", map_rows_by_first_cell(page))

    def test_no_page_without_collectibles(self):
        with DataDirectory(build_reference_claims()) as root:
            pages = dict(manual_reference_pages.render_reference_pages(datamodel.load_dataset(root), "ru"))
        self.assertNotIn("collectibles", pages)

    def test_coverage_counts_collectibles(self):
        collectibles = [build_collectible("cards"), build_collectible("hidden", claims=["v", "u"])]
        report = self.build_pages(collectibles)[1]
        self.assertIn(f"| {self.labels['collectibles_title']} | 1 | 0 | 1 |", report)
        self.assertIn("- `hidden` (collectibles)", report)

    def test_point_names_its_collectible_on_the_locations_page(self):
        point = build_location("card-1", layer="collectible", collectible="cards")
        page = self.build_pages([build_collectible("cards")], locations=[point])[0]["locations"]
        header = " | ".join(self.labels[key] for key in ("place", "district", "owner", "landmark", "coordinates"))
        self.assertIn(f"| {header} |", page)
        self.assertIn("| card-1 | ocean-beach | cards |", page)

    def test_hidden_collectible_is_not_named_on_the_locations_page(self):
        point = build_location("card-1", layer="collectible", collectible="cards")
        collectible = build_collectible("cards", claims=["v", "u"])
        page = self.build_pages([collectible], locations=[point])[0]["locations"]
        self.assertIn("| card-1 | ocean-beach |  |", page)


if __name__ == "__main__":
    unittest.main()
