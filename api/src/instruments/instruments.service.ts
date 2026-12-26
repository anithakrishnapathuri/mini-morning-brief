import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

export interface Instrument {
  symbol: string;
  name: string;
  sector: string;
}

@Injectable()
export class InstrumentsService {
  constructor(private readonly database: DatabaseService) {}

  async findAll(): Promise<Instrument[]> {
    const { rows } = await this.database.query<Instrument>(
      'SELECT symbol, name, sector FROM instruments ORDER BY symbol',
    );
    return rows;
  }

  async exists(symbol: string): Promise<boolean> {
    const { rows } = await this.database.query('SELECT 1 FROM instruments WHERE symbol = $1', [symbol]);
    return rows.length > 0;
  }
}
