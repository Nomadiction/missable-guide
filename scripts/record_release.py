"""Record the ids and guide steps of the current data as released, run by the owner when a bundle goes out to players.

From then on build_bundle.py stops if one of these ids leaves data/ without a replacement in the same file, or if the
number of a released step gets another action.
"""

from __future__ import annotations

import sys
from pathlib import Path

import datamodel
import id_stability
from exit_codes import EXIT_INVALID_DATA, EXIT_OK

PROJECT_ROOT = Path(__file__).resolve().parent.parent


def main(data_dir: Path = PROJECT_ROOT / "data") -> int:
    dataset = datamodel.load_dataset(data_dir)
    registry, registry_errors = id_stability.read_registry(data_dir)
    errors = [*datamodel.validate_dataset(dataset), *registry_errors]
    if errors:
        datamodel.print_data_errors(errors, "Release record")
        return EXIT_INVALID_DATA
    # Recording would make a moved step number the released one, and the build could no longer notice it.
    changed = id_stability.check_released_ids(registry, dataset)
    if changed:
        datamodel.print_data_errors(changed, "Release record")
        return EXIT_INVALID_DATA
    registry = id_stability.add_released_ids(registry, dataset)
    id_stability.write_registry(data_dir, registry)
    print(f"recorded {sum(len(registry[kind]) for kind in id_stability.TRACKED_KINDS)} released ids")
    return EXIT_OK


if __name__ == "__main__":
    sys.exit(main())
