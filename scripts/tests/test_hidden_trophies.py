import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import bundle_content  # noqa: E402
import datamodel  # noqa: E402
from test_datamodel import DataDirectory, build_claim  # noqa: E402
from test_guide_reference import build_guide  # noqa: E402
from test_story_reference import build_chapter  # noqa: E402
from test_trophy_reference import build_trophy  # noqa: E402



def build_hidden_trophy(title="Ten Pin", **extra):
    return build_trophy("ten-pin", title={"ru": title, "en": title}, hidden=True, **extra)


def build_text(text):
    return {"ru": text, "en": text}


def load(claims, trophies, **records):
    chapters = [build_chapter("ch1", 1, title=build_text("Chapter 1: Paradise"))]
    with DataDirectory(claims, chapters=chapters, trophies=trophies, **records) as root:
        return datamodel.load_dataset(root)


def list_closed_facts(claims, trophy):
    dataset = load(claims, [trophy])
    facts = bundle_content.build_main_file(dataset, "ru")["facts"]
    return [fact["id"] for fact in facts if fact.get("names_hidden_trophy")]


class FactsNamingHiddenTrophies(unittest.TestCase):
    def test_only_the_fact_that_names_a_hidden_trophy_is_flagged(self):
        claims = [
            build_claim("v"),
            build_claim("named", statement=build_text("For ten pin, ride a motorcycle.")),
            build_claim("part", statement=build_text("Often pinned.")),
        ]
        self.assertEqual(list_closed_facts(claims, build_hidden_trophy()), ["named"])

    def test_a_trophy_the_game_shows_closes_nothing(self):
        claims = [build_claim("v", statement=build_text("For Ten Pin, ride."))]
        self.assertEqual(list_closed_facts(claims, build_hidden_trophy() | {"hidden": False}), [])

    def test_a_name_in_a_variant_counts_too(self):
        variant = {"statement": build_text("It is Ten Pin."), "sources": [{"source": "d1", "note": "другое"}]}
        claims = [build_claim("v", status="disputed", variants=[variant])]
        self.assertEqual(list_closed_facts(claims, build_hidden_trophy()), ["v"])

    def test_a_name_shared_with_a_chapter_is_the_trophy_only_in_the_facts_of_the_trophy(self):
        claims = [
            build_claim("v", statement=build_text("Paradise comes after the chapter.")),
            build_claim("chapter", statement=build_text("Chapter 1 is called Paradise.")),
        ]
        self.assertEqual(list_closed_facts(claims, build_hidden_trophy("Paradise!")), ["v"])

    def test_a_common_name_is_the_trophy_next_to_the_word_or_in_the_facts_of_the_trophy(self):
        claims = [
            build_claim("v", statement=build_text("Trust is for the motel.")),
            build_claim("person", statement=build_text("Trust him in the motel.")),
            build_claim("named", statement={"ru": "За это дают трофей Trust.", "en": "It gives the Trust trophy."}),
        ]
        self.assertEqual(list_closed_facts(claims, build_hidden_trophy("Trust", title_is_common=True)), ["v", "named"])


class AdviceNamingHiddenTrophies(unittest.TestCase):
    def collect_errors(self, **records):
        return datamodel.validate_dataset(load([build_claim("v")], [build_hidden_trophy()], **records))

    def test_tip_and_guide_may_not_name_a_hidden_trophy(self):
        tip = {"id": "t", "topic": "topic", "priority": 1, "advice": build_text("Go for Ten Pin."), "based_on": ["v"]}
        guide = build_guide("kick", title=build_text("Get Ten Pin"))
        errors = self.collect_errors(tips=[tip], guides=[guide])
        for label in ("tip t", "guide kick"):
            with self.subTest(label=label):
                self.assertTrue(any(line.startswith(f"{label}: names hidden trophy ten-pin") for line in errors))

    def test_advice_without_the_name_passes(self):
        tip = {"id": "t", "topic": "topic", "priority": 1, "advice": build_text("Kick ten."), "based_on": ["v"]}
        self.assertFalse(any("hidden trophy" in line for line in self.collect_errors(tips=[tip])))

    def test_trophy_without_a_title_is_reported_by_its_own_check(self):
        dataset = load([build_claim("v")], [build_hidden_trophy() | {"title": None, "claims": None}])
        self.assertTrue(any(line.startswith("trophy ten-pin: needs title") for line in datamodel.validate_dataset(dataset)))


if __name__ == "__main__":
    unittest.main()
