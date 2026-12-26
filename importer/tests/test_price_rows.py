from datetime import date
from decimal import Decimal

import pytest

from price_rows import InvalidRow, clean_rows, parse_row

VALID = {
    "date": "2026-12-17",
    "symbol": "ALPHAENG",
    "name": "Alpha Engineering Ltd",
    "sector": "Capital Goods",
    "open": "1365",
    "high": "1416.18",
    "low": "1363.09",
    "close": "1412.71",
    "volume": "468000",
}


def raw(**changes):
    return {**VALID, **changes}


def test_parses_a_valid_row():
    row = parse_row(raw())
    assert row.trade_date == date(2026, 12, 17)
    assert row.close == Decimal("1412.71")
    assert row.volume == 468000


def test_tidies_spaces_and_symbol_case():
    assert parse_row(raw(symbol=" alphaeng ")).symbol == "ALPHAENG"


@pytest.mark.parametrize(
    "changes, reason",
    [
        ({"close": ""}, "missing close"),
        ({"symbol": "  "}, "missing symbol"),
        ({"volume": None}, "missing volume"),
        ({"date": "17-12-2026"}, "date is not YYYY-MM-DD"),
        ({"date": "2026-02-30"}, "date does not exist"),
        ({"open": "abc"}, "open is not a number"),
        ({"close": "-5"}, "close must be above zero"),
        ({"close": "NaN"}, "close must be above zero"),
        ({"volume": "12.5"}, "volume is not a whole number"),
        ({"volume": "-100"}, "volume must be above zero"),
        ({"volume": "0"}, "volume must be above zero"),
        ({"high": "1300"}, "high 1300 is below low"),
        ({"open": "1500"}, "open 1500 is outside"),
        ({"close": "1200"}, "close 1200 is outside"),
    ],
)
def test_rejects_bad_rows_with_a_reason(changes, reason):
    with pytest.raises(InvalidRow, match=reason):
        parse_row(raw(**changes))


def test_keeps_the_first_row_and_reports_both_kinds_of_duplicate():
    rows, skipped = clean_rows([(2, raw()), (3, raw()), (4, raw(volume="999"))])

    assert [row.volume for row in rows] == [468000]
    assert [(row.line_number, row.reason) for row in skipped] == [
        (3, "exact duplicate of line 2"),
        (4, "conflicting duplicate of line 2"),
    ]


def test_an_invalid_row_does_not_block_a_later_valid_one():
    rows, skipped = clean_rows([(2, raw(close="")), (3, raw())])

    assert len(rows) == 1
    assert [row.line_number for row in skipped] == [2]
