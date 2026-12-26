"""Loads a daily price CSV into PostgreSQL.

Usage: DATABASE_URL=postgres://... python import_prices.py ../data/sample_data.csv
"""

import csv
import logging
import os
import sys
from pathlib import Path

from database import save_rows
from price_rows import COLUMNS, PriceRow, SkippedRow, clean_rows

log = logging.getLogger("import")


def read_csv(path: Path) -> tuple[list[PriceRow], list[SkippedRow]]:
    # utf-8-sig drops the invisible marker that Excel adds to the start of a CSV.
    with path.open(newline="", encoding="utf-8-sig") as file:
        reader = csv.DictReader(file)
        missing = set(COLUMNS) - set(reader.fieldnames or [])
        if missing:
            raise SystemExit(f"{path} is missing columns: {', '.join(sorted(missing))}")
        # Spreadsheet exports often end with rows of empty cells. They hold no data to report.
        filled_rows = ((reader.line_num, row) for row in reader if any(row.values()))
        return clean_rows(filled_rows)


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s", stream=sys.stdout)
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python import_prices.py <csv file>")
    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        raise SystemExit("DATABASE_URL is not set")

    rows, skipped = read_csv(Path(sys.argv[1]))
    for row in skipped:
        log.warning("Skipped line %d: %s | %s", row.line_number, row.reason, dict(row.raw))
    save_rows(database_url, rows)
    log.info("Import finished: %d rows saved, %d rows skipped", len(rows), len(skipped))


if __name__ == "__main__":
    main()
