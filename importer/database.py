"""Writes clean price rows to PostgreSQL."""

from typing import Sequence

import psycopg

from price_rows import PriceRow

UPSERT_INSTRUMENT = """
    INSERT INTO instruments (symbol, name, sector)
    VALUES (%s, %s, %s)
    ON CONFLICT (symbol) DO UPDATE SET name = EXCLUDED.name, sector = EXCLUDED.sector
"""

# Updating on conflict means a corrected file can be re-imported to fix old values.
UPSERT_PRICE = """
    INSERT INTO daily_prices (symbol, trade_date, open, high, low, close, volume)
    VALUES (%s, %s, %s, %s, %s, %s, %s)
    ON CONFLICT (symbol, trade_date) DO UPDATE SET
        open = EXCLUDED.open, high = EXCLUDED.high, low = EXCLUDED.low,
        close = EXCLUDED.close, volume = EXCLUDED.volume
"""


def save_rows(database_url: str, rows: Sequence[PriceRow]) -> None:
    """Saves all rows in one transaction, so a failure leaves the data unchanged."""
    instruments = {row.symbol: (row.symbol, row.name, row.sector) for row in rows}
    prices = [
        (row.symbol, row.trade_date, row.open, row.high, row.low, row.close, row.volume)
        for row in rows
    ]
    with psycopg.connect(database_url) as connection, connection.cursor() as cursor:
        cursor.executemany(UPSERT_INSTRUMENT, list(instruments.values()))
        cursor.executemany(UPSERT_PRICE, prices)
