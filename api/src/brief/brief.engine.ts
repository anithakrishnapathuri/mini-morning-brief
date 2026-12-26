import Decimal from 'decimal.js';
import { calculateFacts, REQUIRED_TRADING_DAYS } from './facts';
import { evaluateFlags } from './flags';
import { compareBriefs } from './ordering';
import { noTradeSentence, NOT_ENOUGH_HISTORY, factsSentence } from './sentence';
import type { StockBrief, StockHistory } from './brief.types';

/** Builds the ordered brief. Pure: the same histories and date always give the same result. */
export function buildBrief(histories: StockHistory[], briefDate: string): StockBrief[] {
  return histories.map((history) => buildStockBrief(history, briefDate)).sort(compareBriefs);
}

function buildStockBrief({ symbol, name, sector, prices }: StockHistory, briefDate: string): StockBrief {
  const stock = { symbol, name, sector };
  const [latest, ...earlier] = prices;

  if (!latest || prices.length < REQUIRED_TRADING_DAYS) {
    return { ...stock, status: 'not_enough_history', facts: null, flags: [], sentence: NOT_ENOUGH_HISTORY };
  }
  // The stock has history but did not trade on this date. Showing its last trading
  // day as if it were the brief date would be wrong, so say so instead.
  if (latest.date !== briefDate) {
    const sentence = noTradeSentence(symbol, briefDate, latest.date, new Decimal(latest.close));
    return { ...stock, status: 'no_trade', facts: null, flags: [], sentence };
  }

  const facts = calculateFacts(latest, earlier);
  return { ...stock, status: 'ok', facts, flags: evaluateFlags(facts), sentence: factsSentence(symbol, facts) };
}
