import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { Instrument, InstrumentsService } from '../instruments/instruments.service';

@Injectable()
export class WatchlistService {
  constructor(
    private readonly database: DatabaseService,
    private readonly instruments: InstrumentsService,
  ) {}

  async findAll(): Promise<Instrument[]> {
    const { rows } = await this.database.query<Instrument>(
      `SELECT i.symbol, i.name, i.sector
         FROM watchlist w
         JOIN instruments i USING (symbol)
        ORDER BY w.added_at, i.symbol`,
    );
    return rows;
  }

  async add(symbol: string): Promise<void> {
    if (!(await this.instruments.exists(symbol))) {
      throw new NotFoundException(`Unknown symbol: ${symbol}`);
    }
    // ON CONFLICT keeps this correct even if two requests add the same stock at once.
    const { rowCount } = await this.database.query(
      'INSERT INTO watchlist (symbol) VALUES ($1) ON CONFLICT DO NOTHING',
      [symbol],
    );
    if (rowCount === 0) {
      throw new ConflictException(`${symbol} is already on the watchlist`);
    }
  }

  async remove(symbol: string): Promise<void> {
    const { rowCount } = await this.database.query('DELETE FROM watchlist WHERE symbol = $1', [symbol]);
    if (rowCount === 0) {
      throw new NotFoundException(`${symbol} is not on the watchlist`);
    }
  }
}
