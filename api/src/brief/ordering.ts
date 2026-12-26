import type { FlagLevel, StockBrief } from './brief.types';

const LEVEL_RANK: Record<FlagLevel, number> = { critical: 3, caution: 2, info: 1 };

/**
 * Highest flag level first, then the largest day change in either direction.
 * Stocks without facts go last, and symbol breaks any remaining tie.
 */
export function compareBriefs(a: StockBrief, b: StockBrief): number {
  return highestRank(b) - highestRank(a) || compareChangeSize(a, b) || a.symbol.localeCompare(b.symbol);
}

function highestRank({ flags }: StockBrief): number {
  return Math.max(0, ...flags.map((flag) => LEVEL_RANK[flag.level]));
}

function compareChangeSize(a: StockBrief, b: StockBrief): number {
  if (!a.facts || !b.facts) {
    return Number(b.facts !== null) - Number(a.facts !== null);
  }
  return b.facts.dayChangePct.abs().comparedTo(a.facts.dayChangePct.abs());
}
