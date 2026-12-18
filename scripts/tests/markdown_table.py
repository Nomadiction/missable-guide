"""Reading back the Markdown tables the manual builders write, for tests of the generated pages."""

from __future__ import annotations


def read_table_cells(page: str) -> list[list[str]]:
    """Every row of the page's tables as its cell texts, the header row included and the divider row left out."""
    rows = [line for line in page.splitlines() if line.startswith("| ") and "---" not in line]
    return [row.strip("|").split(" | ") for row in rows]


def map_rows_by_first_cell(page: str) -> dict[str, list[str]]:
    """Map the first cell of each table row to the row's cells, all stripped, so tests look rows up by title."""
    return {row[0].strip(): [cell.strip() for cell in row] for row in read_table_cells(page)}
