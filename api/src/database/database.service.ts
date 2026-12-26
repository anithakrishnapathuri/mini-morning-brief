import { Injectable, OnApplicationShutdown } from '@nestjs/common';
import { Pool, QueryResult, QueryResultRow, types } from 'pg';

// By default pg turns DATE into a JavaScript Date at local midnight, which can
// shift the day between time zones. Trading dates stay as plain YYYY-MM-DD text.
types.setTypeParser(types.builtins.DATE, (value) => value);

@Injectable()
export class DatabaseService implements OnApplicationShutdown {
  private readonly pool: Pool;

  constructor() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL is not set');
    }
    this.pool = new Pool({ connectionString, max: 5 });
  }

  query<Row extends QueryResultRow>(sql: string, params: unknown[] = []): Promise<QueryResult<Row>> {
    return this.pool.query<Row>(sql, params);
  }

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}
