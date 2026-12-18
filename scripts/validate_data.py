"""Check data/ against the project rules. Exit code 1 means the data must not be built."""

from __future__ import annotations

import sys
from dataclasses import fields
from pathlib import Path

import datamodel
import source_checks
from exit_codes import EXIT_INVALID_DATA, EXIT_OK

PROJECT_ROOT = Path(__file__).resolve().parent.parent


def main(data_dir: Path = PROJECT_ROOT / "data") -> int:
    dataset = datamodel.load_dataset(data_dir)
    errors = datamodel.validate_dataset(dataset)
    for error in errors:
        print(f"ERROR {error}")
    for source_id in source_checks.find_unused_sources(dataset.sources, dataset.claims):
        print(f"WARNING source {source_id}: no claim cites it")

    counts = datamodel.count_claims_by_status(dataset)
    print(", ".join(f"{field.name} {len(getattr(dataset, field.name))}" for field in fields(dataset) if field.name != "errors"))
    print(", ".join(f"{status} {count}" for status, count in counts.items()))
    print("FAILED" if errors else "OK")
    return EXIT_INVALID_DATA if errors else EXIT_OK


if __name__ == "__main__":
    sys.exit(main())
