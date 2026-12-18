"""Fetch the gtadb map tiles the app draws its map on into build/tiles/day/, from one pinned commit of gtadb.

gtadb publishes its tiles under CC BY 4.0 and asks to take them through git instead of its site
(docs/decisions/2026-12-18_map-tiles.md), so this makes a blobless sparse clone of only the tile set and the zoom
levels the app uses. A run with the tiles already in place for the pinned commit changes nothing.
"""

from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

from exit_codes import EXIT_OK

PROJECT_ROOT = Path(__file__).resolve().parent.parent
GTADB_REPOSITORY = "https://github.com/rolux/gtadb.org.git"
# gtadb commit of 2026-12-18 the tiles are taken from; a newer map is a new commit here.
GTADB_COMMIT = "2aef1a882e7404a837b7f0241fd2831ab7b83755"
# The tile set cut from the game's own map, named "official" in gtadb's tiles.py.
TILE_SET_PATH = "maps/tiles/6/day"
# Zoom levels kept: level 0 shows the whole state in 1024 px, level 5 is one metre of the game per pixel.
FETCHED_MIN_LEVEL = 0
FETCHED_MAX_LEVEL = 5
# Tiles of levels 0 to 5 in the pinned commit, so a clone that came back short fails the build instead of the map.
EXPECTED_TILE_COUNT = 7840
CLONE_DIR = PROJECT_ROOT / "build" / "gtadb"
TILES_DIR = PROJECT_ROOT / "build" / "tiles" / "day"
# File in TILES_DIR naming the commit its tiles came from.
COMMIT_MARK_FILE = "COMMIT"


class TileFetchError(RuntimeError):
    """The clone ran but did not give the tiles the app expects."""


def main() -> int:
    if read_fetched_commit(TILES_DIR) == GTADB_COMMIT:
        print(f"tiles of gtadb {GTADB_COMMIT[:12]} already in {TILES_DIR}")
        return EXIT_OK
    clone_tile_set(CLONE_DIR)
    count = copy_kept_levels(CLONE_DIR / TILE_SET_PATH, TILES_DIR)
    check_tile_count(count)
    (TILES_DIR / COMMIT_MARK_FILE).write_text(GTADB_COMMIT, encoding="utf-8")
    shutil.rmtree(CLONE_DIR, ignore_errors=True)
    print(f"fetched {count} tiles of gtadb {GTADB_COMMIT[:12]} into {TILES_DIR}")
    return EXIT_OK


def read_fetched_commit(tiles_dir: Path) -> str | None:
    mark = tiles_dir / COMMIT_MARK_FILE
    return mark.read_text(encoding="utf-8").strip() if mark.is_file() else None


def clone_tile_set(clone_dir: Path) -> None:
    """Check out the pinned commit with only the kept zoom levels of the tile set on disk."""
    shutil.rmtree(clone_dir, ignore_errors=True)
    clone_dir.parent.mkdir(parents=True, exist_ok=True)
    run_git(["clone", "--filter=blob:none", "--no-checkout", "--sparse", GTADB_REPOSITORY, str(clone_dir)])
    run_git(["-C", str(clone_dir), "sparse-checkout", "set", "--no-cone", *build_sparse_patterns()])
    run_git(["-C", str(clone_dir), "checkout", "--quiet", GTADB_COMMIT])


def build_sparse_patterns() -> list[str]:
    return [f"/{TILE_SET_PATH}/{zoom}/" for zoom in range(FETCHED_MIN_LEVEL, FETCHED_MAX_LEVEL + 1)]


def run_git(arguments: list[str]) -> None:
    subprocess.run(["git", *arguments], check=True)


def copy_kept_levels(source: Path, target: Path) -> int:
    """Replace target with the kept zoom levels of source and return how many tiles it holds."""
    shutil.rmtree(target, ignore_errors=True)
    for zoom in range(FETCHED_MIN_LEVEL, FETCHED_MAX_LEVEL + 1):
        shutil.copytree(source / str(zoom), target / str(zoom))
    return count_tiles(target)


def count_tiles(tiles_dir: Path) -> int:
    return sum(1 for _ in tiles_dir.glob("*/*.jpg"))


def check_tile_count(count: int) -> None:
    if count != EXPECTED_TILE_COUNT:
        raise TileFetchError(f"gtadb {GTADB_COMMIT[:12]} gave {count} tiles, expected {EXPECTED_TILE_COUNT}")


if __name__ == "__main__":
    sys.exit(main())
