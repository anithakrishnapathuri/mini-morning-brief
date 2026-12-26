import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import type { DailyPrice, StockHistory } from './brief.types';
import { REQUIRED_TRADING_DAYS } from './facts';

type HistoryRow = Omit<StockHistory, 'prices'> & { [Key in keyof DailyPrice]: DailyPrice[Key] | null };

@Injectable()
export class BriefRepository {
  constructor(private readonly database: DatabaseService) {}

  async latestDate(): Promise<string | null> {
    const { rows } = await this.database.query<{ latest: string | null }>(
      'SELECT max(trade_date) AS latest FROM daily_prices',
    );
    return rows[0]?.latest ?? null;
  }

  async hasDataFor(date: string): Promise<boolean> {
    const { rows } = await this.database.query('SELECT 1 FROM daily_prices WHERE trade_date = $1 LIMIT 1', [date]);
    return rows.length > 0;
  }

  /** Reads each watchlist stock with its most recent trading days up to `date`, newest first. */
  async watchlistHistories(date: string): Promise<StockHistory[]> {
    // LEFT JOIN keeps a stock that has no prices yet, so it still gets a card.
    const { rows } = await this.database.query<HistoryRow>(
      `SELECT i.symbol, i.name, i.sector, p.trade_date AS date, p.close, p.volume
         FROM watchlist w
         JOIN instruments i USING (symbol)
         LEFT JOIN LATERAL (
           SELECT trade_date, close, volume
             FROM daily_prices
            WHERE symbol = w.symbol AND trade_date <= $1
            ORDER BY trade_date DESC
            LIMIT $2
         ) p ON true
        ORDER BY i.symbol, p.trade_date DESC`,
      [date, REQUIRED_TRADING_DAYS],
    );
    return groupBySymbol(rows);
  }
}

function groupBySymbol(rows: HistoryRow[]): StockHistory[] {
  const histories = new Map<string, StockHistory>();
  for (const { symbol, name, sector, date, close, volume } of rows) {
    const history = histories.get(symbol) ?? { symbol, name, sector, prices: [] };
    if (date !== null && close !== null && volume !== null) {
      history.prices.push({ date, close, volume });
    }
    histories.set(symbol, history);
  }
  return [...histories.values()];
}
