import type Decimal from 'decimal.js';
import type { Facts } from './brief.types';

export const NOT_ENOUGH_HISTORY = 'Not enough history';

export function factsSentence(symbol: string, { close, dayChangePct, volumeRatio }: Facts): string {
  return (
    `${symbol} closed at ${formatRupees(close)}, ${describeChange(dayChangePct)}, ` +
    `on ${volumeRatio.toFixed(1)} times its 20-day average volume.`
  );
}

export function noTradeSentence(symbol: string, briefDate: string, lastDate: string, lastClose: Decimal): string {
  return (
    `${symbol} has no trading data for ${formatDate(briefDate)}. ` +
    `It last closed at ${formatRupees(lastClose)} on ${formatDate(lastDate)}.`
  );
}

function describeChange(dayChangePct: Decimal): string {
  if (dayChangePct.isZero()) {
    return 'unchanged';
  }
  const direction = dayChangePct.isPositive() ? 'up' : 'down';
  const size = dayChangePct.abs().toFixed(2);
  return size === '0.00' ? `${direction} less than 0.01%` : `${direction} ${size}%`;
}

function formatRupees(amount: Decimal): string {
  const formatter = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `₹${formatter.format(amount.toNumber())}`;
}

function formatDate(isoDate: string): string {
  const formatter = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  return formatter.format(new Date(isoDate));
}
