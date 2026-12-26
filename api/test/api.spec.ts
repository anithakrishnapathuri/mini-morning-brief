import type { Server } from 'node:http';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

// These tests empty the tables, so they only ever run against a separate database.
const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error('TEST_DATABASE_URL is not set');
}
process.env.DATABASE_URL = testDatabaseUrl;

import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { DatabaseService } from '../src/database/database.service';

const LATEST_DATE = '2026-01-25';

describe('API', () => {
  let app: INestApplication<Server>;
  let database: DatabaseService;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
    database = app.get(DatabaseService);
  });

  afterAll(() => app.close());

  beforeEach(async () => {
    await database.query('TRUNCATE instruments, daily_prices, watchlist');
    await database.query(`INSERT INTO instruments VALUES
      ('LONG', 'Long History Ltd', 'IT'), ('SHORT', 'Short History Ltd', 'Auto'), ('GAP', 'Gap Ltd', 'Pharma')`);
    // LONG trades 1 to 25 Jan and rises 6% on the last day. GAP stops on 24 Jan. SHORT starts on 20 Jan.
    await database.query(`INSERT INTO daily_prices
      SELECT s.symbol, day::date, 100, 106, 100, CASE WHEN day = '${LATEST_DATE}' THEN 106 ELSE 100 END, 1000
        FROM (VALUES ('LONG', '2026-01-01', '2026-01-25'),
                     ('SHORT', '2026-01-20', '2026-01-25'),
                     ('GAP', '2026-01-01', '2026-01-24')) AS s (symbol, first, last),
             generate_series(s.first::date, s.last::date, '1 day') AS day`);
  });

  const api = () => request(app.getHttpServer());
  const watch = (symbol: string) => api().post('/watchlist').send({ symbol });

  it('lists instruments', async () => {
    const { body } = await api().get('/instruments').expect(200);
    expect(body).toHaveLength(3);
    expect(body[0]).toEqual({ symbol: 'GAP', name: 'Gap Ltd', sector: 'Pharma' });
  });

  describe('watchlist', () => {
    it('adds, lists and removes a stock, ignoring letter case', async () => {
      await watch('long').expect(201, { symbol: 'LONG' });
      const { body } = await api().get('/watchlist').expect(200);
      expect(body).toEqual([{ symbol: 'LONG', name: 'Long History Ltd', sector: 'IT' }]);

      await api().delete('/watchlist/long').expect(204);
      await api().get('/watchlist').expect(200, []);
    });

    it('explains what is wrong with a bad request', async () => {
      expect((await watch('NOPE').expect(404)).body.message).toBe('Unknown symbol: NOPE');
      expect((await watch('').expect(400)).body.message[0]).toContain('symbol must be');
      await api().post('/watchlist').send({}).expect(400);
      await api().delete('/watchlist/LONG').expect(404);

      await watch('LONG').expect(201);
      expect((await watch('LONG').expect(409)).body.message).toBe('LONG is already on the watchlist');
    });
  });

  describe('brief', () => {
    it('defaults to the latest date and covers every watchlist stock', async () => {
      await watch('SHORT');
      await watch('GAP');
      await watch('LONG');

      const { body } = await api().get('/brief').expect(200);
      expect(body.date).toBe(LATEST_DATE);
      expect(body.stocks.map((stock: { symbol: string; status: string }) => [stock.symbol, stock.status])).toEqual([
        ['LONG', 'ok'],
        ['GAP', 'no_trade'],
        ['SHORT', 'not_enough_history'],
      ]);
      expect(body.stocks[0].facts).toEqual({ close: 106, dayChangePct: 6, volumeRatio: 1, high20: 100, low20: 100 });
    });

    it('ignores prices after the requested date', async () => {
      await watch('LONG');
      const { body } = await api().get('/brief?date=2026-01-24').expect(200);
      expect(body.stocks[0].facts.dayChangePct).toBe(0);
      expect(body.stocks[0].flags).toEqual([]);
    });

    it.each(['24-01-2026', '2026-02-30', '2026-1-5', ''])('rejects the date "%s"', async (date) => {
      const { body } = await api().get(`/brief?date=${date}`).expect(400);
      expect(body.message[0]).toContain('YYYY-MM-DD');
    });

    it('returns 404 for a date with no data, and names the latest date', async () => {
      const { body } = await api().get('/brief?date=2030-01-01').expect(404);
      expect(body.message).toBe(`No market data for 2030-01-01. The latest date is ${LATEST_DATE}`);
    });

    it('returns 404 before any data is imported', async () => {
      await database.query('TRUNCATE instruments, daily_prices, watchlist');
      await api().get('/brief').expect(404);
    });
  });
});
