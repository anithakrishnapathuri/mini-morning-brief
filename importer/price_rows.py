"""Turns raw CSV rows into clean price rows, and explains every row it rejects.

This module does no file or database work, so the rules can be tested on their own.
"""

import re
from dataclasses import dataclass
from datetime import date
from decimal import Decimal, InvalidOperation
from typing import Iterable, Mapping

COLUMNS = ("date", "symbol", "name", "sector", "open", "high", "low", "close", "volume")
PRICE_COLUMNS = ("open", "high", "low", "close")
ISO_DATE = re.compile(r"\d{4}-\d{2}-\d{2}")


@dataclass(frozen=True)
class PriceRow:
    trade_date: date
    symbol: str
    name: str
    sector: str
    open: Decimal
    high: Decimal
    low: Decimal
    close: Decimal
    volume: int


@dataclass(frozen=True)
class SkippedRow:
    line_number: int
    reason: str
    raw: Mapping[str, str | None]


class InvalidRow(ValueError):
    """Raised with a readable reason when a row breaks a data rule."""


def parse_row(raw: Mapping[str, str | None]) -> PriceRow:
    fields = {column: (raw.get(column) or "").strip() for column in COLUMNS}

    missing = [column for column in COLUMNS if not fields[column]]
    if missing:
        raise InvalidRow(f"missing {', '.join(missing)}")

    prices = {column: _parse_price(column, fields[column]) for column in PRICE_COLUMNS}
    _check_price_range(**prices)

    return PriceRow(
        trade_date=_parse_date(fields["date"]),
        symbol=fields["symbol"].upper(),
        name=fields["name"],
        sector=fields["sector"],
        volume=_parse_volume(fields["volume"]),
        **prices,
    )


def clean_rows(
    numbered_rows: Iterable[tuple[int, Mapping[str, str | None]]],
) -> tuple[list[PriceRow], list[SkippedRow]]:
    """Validates rows and keeps the first valid row for each stock and date."""
    kept: dict[tuple[str, date], tuple[int, PriceRow]] = {}
    skipped: list[SkippedRow] = []

    for line_number, raw in numbered_rows:
        try:
            row = parse_row(raw)
        except InvalidRow as error:
            skipped.append(SkippedRow(line_number, str(error), raw))
            continue

        key = (row.symbol, row.trade_date)
        if key in kept:
            first_line, first_row = kept[key]
            kind = "exact duplicate" if row == first_row else "conflicting duplicate"
            skipped.append(SkippedRow(line_number, f"{kind} of line {first_line}", raw))
            continue

        kept[key] = (line_number, row)

    return [row for _, row in kept.values()], skipped


def _parse_date(value: str) -> date:
    # fromisoformat alone also accepts forms such as 20261217 and 2026-W51-4.
    if not ISO_DATE.fullmatch(value):
        raise InvalidRow(f"date is not YYYY-MM-DD: {value!r}")
    try:
        return date.fromisoformat(value)
    except ValueError:
        raise InvalidRow(f"date does not exist: {value!r}") from None


def _parse_price(column: str, value: str) -> Decimal:
    try:
        price = Decimal(value)
    except InvalidOperation:
        raise InvalidRow(f"{column} is not a number: {value!r}") from None
    # Decimal also parses "NaN" and "Infinity".
    if not price.is_finite() or price <= 0:
        raise InvalidRow(f"{column} must be above zero: {value!r}")
    return price


def _parse_volume(value: str) -> int:
    try:
        volume = int(value)
    except ValueError:
        raise InvalidRow(f"volume is not a whole number: {value!r}") from None
    if volume <= 0:
        raise InvalidRow(f"volume must be above zero: {value!r}")
    return volume


def _check_price_range(open: Decimal, high: Decimal, low: Decimal, close: Decimal) -> None:
    if high < low:
        raise InvalidRow(f"high {high} is below low {low}")
    if not low <= open <= high:
        raise InvalidRow(f"open {open} is outside low-high range {low}-{high}")
    if not low <= close <= high:
        raise InvalidRow(f"close {close} is outside low-high range {low}-{high}")
