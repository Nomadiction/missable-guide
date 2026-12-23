"""Build the app's data bundle in build/bundle/ from data/. Nothing reaches the app except through this script.

A main file per language, one sources file and an SVG per grid of the map scheme, each named by a hash of its
content, plus manifest.json, which the app fetches without cache to learn the current file names.
"""

from __future__ import annotations

import hashlib
import json
import sys
from datetime import date, datetime, timezone
from pathlib import Path
from typing import NamedTuple

import bundle_content
import datamodel
import id_stability
import map_scheme_svg
from compact_json import COMPACT_SEPARATORS
from exit_codes import EXIT_INVALID_DATA, EXIT_OK
from fact_dataset import Dataset
from location_reference import GTADB_ATTRIBUTION
from record_fields import LANGUAGES

PROJECT_ROOT = Path(__file__).resolve().parent.parent
MANIFEST_FILE_NAME = "manifest.json"
# Hex digits of a SHA-256 kept in a file name and in the manifest version: enough to tell builds apart, short to read.
HASH_LENGTH = 12
# Indentation and line ending of the manifest, the one file written for people to read as well.
MANIFEST_INDENT = 2
MANIFEST_LINE_ENDING = "\n"
# Extensions of the files a build writes, so the next build removes exactly those.
BUNDLE_EXTENSIONS = ("json", "svg")


class BundleFile(NamedTuple):
    name: str
    payload: bytes


class ContentFiles(NamedTuple):
    """The files the manifest names: one main file per language, the sources, one drawing per language and grid.

    The drawing heights go with them, so the app can hold a drawing's place on screen before the file arrives.
    """

    main_by_lang: dict[str, BundleFile]
    sources: BundleFile
    maps_by_lang: dict[str, dict[str, BundleFile]]
    map_heights: dict[str, int]


def main(data_dir: Path = PROJECT_ROOT / "data", out_dir: Path = PROJECT_ROOT / "build" / "bundle") -> int:
    dataset = datamodel.load_dataset(data_dir)
    registry, registry_errors = id_stability.read_registry(data_dir)
    released_id_errors = id_stability.check_released_ids(registry, dataset)
    errors = [
        *datamodel.validate_dataset(dataset),
        *registry_errors,
        *released_id_errors,
    ]
    # The size check reads fields a broken record may lack, so it waits for data that passed the rest.
    errors = errors or id_stability.check_mark_storage(dataset)
    if errors:
        datamodel.print_data_errors(errors, "Bundle")
        return EXIT_INVALID_DATA
    built_at = datetime.now(timezone.utc).isoformat(timespec="seconds")
    _write_bundle(build_bundle_files(dataset, registry, built_at), out_dir)
    return EXIT_OK


def build_bundle_files(dataset: Dataset, registry: dict, built_at: str) -> list[BundleFile]:
    """Return every file of the bundle, the manifest last; the same dataset, registry and time give the same bytes."""
    grids = map_scheme_svg.group_cells_by_grid(bundle_content.select_shown_map_cells(dataset), dataset.regions)
    content = ContentFiles(
        main_by_lang={lang: _build_main_bundle_file(dataset, lang) for lang in LANGUAGES},
        sources=_build_hashed_file("sources", "json", _encode_compact(bundle_content.build_sources_file(dataset))),
        maps_by_lang={lang: _build_map_files(grids, dataset, lang) for lang in LANGUAGES},
        map_heights={grid_id: map_scheme_svg.measure_grid(cells)[1] for grid_id, cells in grids.items()},
    )
    manifest = _build_manifest(dataset, registry, content, built_at)
    return [*_list_content_files(content), BundleFile(MANIFEST_FILE_NAME, _encode_manifest(manifest))]


def _write_bundle(files: list[BundleFile], out_dir: Path) -> None:
    """Replace the previous build, so the folder holds only the files the new manifest names."""
    out_dir.mkdir(parents=True, exist_ok=True)
    for extension in BUNDLE_EXTENSIONS:
        for old_file in out_dir.glob(f"*.{extension}"):
            old_file.unlink()
    for bundle_file in files:
        (out_dir / bundle_file.name).write_bytes(bundle_file.payload)
        print(f"built {bundle_file.name}, {len(bundle_file.payload)} bytes")


def _build_main_bundle_file(dataset: Dataset, lang: str) -> BundleFile:
    return _build_hashed_file(f"data.{lang}", "json", _encode_compact(bundle_content.build_main_file(dataset, lang)))


def _build_map_files(grids: dict[str, list[dict]], dataset: Dataset, lang: str) -> dict[str, BundleFile]:
    return {
        grid_id: _build_hashed_file(f"map.{lang}.{grid_id}", "svg", _encode_svg(cells, dataset, lang))
        for grid_id, cells in grids.items()
    }


def _encode_svg(cells: list[dict], dataset: Dataset, lang: str) -> bytes:
    return map_scheme_svg.render_grid_svg(cells, dataset.regions, lang).encode("utf-8")


def _encode_compact(content: dict) -> bytes:
    text = json.dumps(content, ensure_ascii=False, separators=COMPACT_SEPARATORS, default=_format_date)
    return text.encode("utf-8")


def _format_date(value: object) -> str:
    """YAML reads a bare 2026-12-09 as a date, and the app reads it as an ISO string."""
    if isinstance(value, date):
        return value.isoformat()
    raise TypeError(f"bundle cannot hold a value of type {type(value).__name__}: {value!r}")


def _build_hashed_file(stem: str, extension: str, payload: bytes) -> BundleFile:
    digest = hashlib.sha256(payload).hexdigest()
    return BundleFile(f"{stem}.{digest[:HASH_LENGTH]}.{extension}", payload)


def _list_content_files(content: ContentFiles) -> list[BundleFile]:
    map_files = [bundle_file for grid_files in content.maps_by_lang.values() for bundle_file in grid_files.values()]
    return [*content.main_by_lang.values(), content.sources, *map_files]


def _build_manifest(dataset: Dataset, registry: dict, content: ContentFiles, built_at: str) -> dict:
    """The version hashes every content file and every other manifest field but the build time.

    It therefore changes exactly when anything the app reads changes, and not when the same data is rebuilt.
    """
    described = {
        "patch": bundle_content.find_latest_checked_patch(dataset),
        "files": {lang: bundle_file.name for lang, bundle_file in content.main_by_lang.items()},
        "sources": content.sources.name,
        "maps": {
            lang: {grid_id: bundle_file.name for grid_id, bundle_file in grid_files.items()}
            for lang, grid_files in content.maps_by_lang.items()
        },
        "map_heights": content.map_heights,
        "replacements": registry.get(id_stability.REPLACEMENTS_KEY, []),
        "attribution": GTADB_ATTRIBUTION,
    }
    payloads = [bundle_file.payload for bundle_file in _list_content_files(content)]
    version = hashlib.sha256(b"".join([*payloads, _encode_compact(described)]))
    return {"version": version.hexdigest()[:HASH_LENGTH], "built_at": built_at, **described}




def _encode_manifest(manifest: dict) -> bytes:
    text = json.dumps(manifest, ensure_ascii=False, indent=MANIFEST_INDENT, default=_format_date)
    return f"{text}{MANIFEST_LINE_ENDING}".encode("utf-8")


if __name__ == "__main__":
    sys.exit(main())
