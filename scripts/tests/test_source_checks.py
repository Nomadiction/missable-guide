import contextlib
import io
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import datamodel  # noqa: E402
import source_checks  # noqa: E402
import validate_data  # noqa: E402
from exit_codes import EXIT_OK  # noqa: E402
from test_datamodel import DataDirectory, build_claim, build_source, collect_validation_errors  # noqa: E402


def build_sources_sharing_url(first_url, second_url):
    return [build_source("b1", url=first_url), build_source("c1", tier="C", kind="fan_db", url=second_url)]


class SourceUrls(unittest.TestCase):
    def test_second_id_of_the_same_page_is_reported(self):
        sources = build_sources_sharing_url("https://example.test/page", "https://example.test/page")
        errors = collect_validation_errors([build_claim("v")], sources=sources)
        self.assertIn("source c1: url is taken by source b1", errors)

    def test_trailing_slash_does_not_make_another_page(self):
        sources = build_sources_sharing_url("https://example.test/page/", "https://example.test/page")
        errors = collect_validation_errors([build_claim("v")], sources=sources)
        self.assertIn("source c1: url is taken by source b1", errors)

    def test_different_pages_pass(self):
        sources = build_sources_sharing_url("https://one.example.test/page", "https://two.example.test/page")
        self.assertEqual(collect_validation_errors([build_claim("v")], sources=sources), [])


class UnusedSources(unittest.TestCase):
    def find_unused(self, claims):
        with DataDirectory(claims) as root:
            dataset = datamodel.load_dataset(root)
        return source_checks.find_unused_sources(dataset.sources, dataset.claims)

    def test_source_no_claim_cites_is_found(self):
        unused = self.find_unused([build_claim("v", sources=("b1", "c1"))])
        self.assertIn("d1", unused)
        self.assertNotIn("b1", unused)

    def test_source_cited_only_by_a_variant_counts_as_used(self):
        variant = {"statement": {"ru": "Иначе.", "en": "Otherwise."}, "sources": [{"source": "d1", "note": "иначе"}]}
        unused = self.find_unused([build_claim("v", status="disputed", variants=[variant])])
        self.assertNotIn("d1", unused)

    def test_unused_source_is_a_warning_and_does_not_fail_validation(self):
        with DataDirectory([build_claim("v")]) as root:
            output = io.StringIO()
            with contextlib.redirect_stdout(output):
                exit_code = validate_data.main(root)
        self.assertEqual(exit_code, EXIT_OK)
        self.assertIn("WARNING source d1: no claim cites it", output.getvalue().splitlines())


if __name__ == "__main__":
    unittest.main()
