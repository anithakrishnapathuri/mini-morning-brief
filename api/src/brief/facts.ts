import Decimal from 'decimal.js';
import type { DailyPrice, Facts } from './brief.types';

export const LOOKBACK_DAYS = 20;
/** The brief date itself plus the 20 trading days before it. */
export const REQUIRED_TRADING_DAYS = LOOKBACK_DAYS + 1;

/**
 * Decimal is used instead of number because the flag rules have exact limits.
 * With floating point, a true 5% move can come out as 4.999999999999999.
 *
 * @param earlier trading days before `today`, newest first
 */
export function calculateFacts(today: DailyPrice, earlier: DailyPrice[]): Facts {
  const previousDays = earlier.slice(0, LOOKBACK_DAYS);
  const previousDay = previousDays[0];
  if (!previousDay || previousDays.length < LOOKBACK_DAYS) {
    throw new Error(`calculateFacts needs ${LOOKBACK_DAYS} earlier trading days, got ${previousDays.length}`);
  }

  const close = new Decimal(today.close);
  const previousClose = new Decimal(previousDay.close);
  const closes = previousDays.map((day) => new Decimal(day.close));
  const averageVolume = Decimal.sum(...previousDays.map((day) => day.volume)).div(LOOKBACK_DAYS);

  return {
    close,
    dayChangePct: close.minus(previousClose).div(previousClose).times(100),
    volumeRatio: new Decimal(today.volume).div(averageVolume),
    high20: Decimal.max(...closes),
    low20: Decimal.min(...closes),
  };
}
