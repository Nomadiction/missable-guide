import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import datamodel  # noqa: E402
from test_datamodel import DataDirectory, build_claim, build_topic, collect_validation_errors  # noqa: E402


def build_section(section_id, claim_ids, **extra):
    return {"id": section_id, "title": {"ru": "Раздел", "en": "Section"}, "claims": list(claim_ids), **extra}


def collect_section_errors(sections, claims=None):
    return collect_validation_errors(claims or [build_claim("v"), build_claim("w")], topic_sections=sections)


class TopicSections(unittest.TestCase):
    def test_every_claim_in_one_section_passes(self):
        self.assertEqual(collect_section_errors([build_section("one", ["v"]), build_section("two", ["w"])]), [])

    def test_publishable_claim_outside_the_sections_is_rejected(self):
        self.assertIn("topic topic: claim 'w' is in no section", collect_section_errors([build_section("one", ["v"])]))

    def test_unverified_claim_may_wait_outside_the_sections(self):
        claims = [build_claim("v"), build_claim("u", status="unverified", sources=("d2",))]
        self.assertEqual(collect_section_errors([build_section("one", ["v"])], claims), [])

    def test_claim_in_two_sections_is_rejected(self):
        errors = collect_section_errors([build_section("one", ["v", "w"]), build_section("two", ["w"])])
        self.assertIn("topic topic: claim 'w' is in 2 sections", errors)

    def test_claim_of_another_topic_is_rejected(self):
        with DataDirectory(
            [build_claim("v")],
            topic_sections=[build_section("one", ["v", "other-fact"])],
            extra_topics=[build_topic("other", order=2)],
        ) as root:
            errors = datamodel.validate_dataset(datamodel.load_dataset(root))
        self.assertIn("topic topic: sections name unknown claim 'other-fact'", errors)

    def test_two_sections_cannot_share_an_id(self):
        errors = collect_section_errors([build_section("one", ["v"]), build_section("one", ["w"])])
        self.assertIn("topic topic: section id 'one' is used 2 times", errors)

    def test_section_id_that_an_address_would_change_is_rejected(self):
        for section_id in ("Два слова", "Upper", "a--b", "", None, 1):
            with self.subTest(section_id=section_id):
                errors = collect_section_errors([build_section(section_id, ["v", "w"])])
                self.assertIn(
                    f"topic topic: section {section_id}: id must be lowercase words joined by hyphens", errors
                )

    def test_section_needs_a_title_in_both_languages_and_claims(self):
        errors = collect_section_errors([build_section("one", ["v", "w"]), build_section("two", [], title={"ru": "Да"})])
        self.assertIn("topic topic: section two: needs title.ru and title.en", errors)
        self.assertIn("topic topic: section two: needs a list of claims", errors)

    def test_section_claims_written_as_one_text_are_reported_once(self):
        errors = collect_section_errors([build_section("one", ["v", "w"]), {**build_section("two", []), "claims": "v"}])
        self.assertEqual(errors, ["topic topic: section two: needs a list of claims"])

    def test_sections_that_are_empty_or_not_records_are_rejected(self):
        for sections in ([], "one", ["one"]):
            with self.subTest(sections=sections):
                self.assertIn(
                    "topic topic: sections must be a non-empty list of records", collect_section_errors(sections)
                )


if __name__ == "__main__":
    unittest.main()
