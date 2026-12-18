import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import fetch_map_tiles  # noqa: E402


def build_tile_set(root: Path, zooms: range) -> None:
    """Two tiles per zoom level, named z,y,x as gtadb names them."""
    for zoom in zooms:
        level = root / str(zoom)
        level.mkdir(parents=True)
        for column in range(2):
            (level / f"{zoom},0,{column}.jpg").write_bytes(b"jpg")


class FetchMapTilesTest(unittest.TestCase):
    def test_sparse_checkout_takes_only_the_kept_levels_of_the_tile_set(self):
        self.assertEqual(
            fetch_map_tiles.build_sparse_patterns(),
            [f"/maps/tiles/6/day/{zoom}/" for zoom in range(0, 6)],
        )

    def test_copy_keeps_levels_zero_to_five_and_drops_closer_ones(self):
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "source"
            target = Path(folder) / "target"
            build_tile_set(source, range(0, 7))
            count = fetch_map_tiles.copy_kept_levels(source, target)
            self.assertEqual(count, 12)
            self.assertFalse((target / "6").exists())

    def test_a_short_clone_fails_instead_of_drawing_a_map_with_holes(self):
        with self.assertRaises(fetch_map_tiles.TileFetchError):
            fetch_map_tiles.check_tile_count(fetch_map_tiles.EXPECTED_TILE_COUNT - 1)
        fetch_map_tiles.check_tile_count(fetch_map_tiles.EXPECTED_TILE_COUNT)

    def test_reads_the_commit_the_tiles_on_disk_came_from(self):
        with tempfile.TemporaryDirectory() as folder:
            tiles = Path(folder)
            self.assertIsNone(fetch_map_tiles.read_fetched_commit(tiles))
            (tiles / fetch_map_tiles.COMMIT_MARK_FILE).write_text("abc\n", encoding="utf-8")
            self.assertEqual(fetch_map_tiles.read_fetched_commit(tiles), "abc")


if __name__ == "__main__":
    unittest.main()
