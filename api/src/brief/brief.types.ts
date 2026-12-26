import type Decimal from 'decimal.js';

export type FlagLevel = 'critical' | 'caution' | 'info';

export type FlagCode = 'LARGE_MOVE' | 'NOTABLE_MOVE' | 'VOLUME_SPIKE' | 'NEW_20_DAY_HIGH' | 'NEW_20_DAY_LOW';

export interface Flag {
  code: FlagCode;
  label: string;
  level: FlagLevel;
}

/** One trading day, as read from the database. */
export interface DailyPrice {
  date: string;
  close: string;
  volume: string;
}

export interface StockHistory {
  symbol: string;
  name: string;
  sector: string;
  /** Trading days up to and including the brief date, newest first. */
  prices: DailyPrice[];
}

/** Exact values. They are rounded only when shown, never before a rule is checked. */
export interface Facts {
  close: Decimal;
  dayChangePct: Decimal;
  volumeRatio: Decimal;
  high20: Decimal;
  low20: Decimal;
}

export type BriefStatus = 'ok' | 'not_enough_history' | 'no_trade';

export interface StockBrief {
  symbol: string;
  name: string;
  sector: string;
  status: BriefStatus;
  facts: Facts | null;
  flags: Flag[];
  sentence: string;
}
