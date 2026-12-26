import type { Facts, Flag } from './brief.types';

const LARGE_MOVE_PCT = 5;
const NOTABLE_MOVE_PCT = 2;
const VOLUME_SPIKE_RATIO = 2;

interface FlagRule extends Flag {
  applies: (facts: Facts) => boolean;
}

/** The flag table from the assignment, one entry per row. */
const FLAG_RULES: FlagRule[] = [
  {
    code: 'LARGE_MOVE',
    label: 'Large move',
    level: 'critical',
    applies: ({ dayChangePct }) => dayChangePct.abs().gte(LARGE_MOVE_PCT),
  },
  {
    code: 'NOTABLE_MOVE',
    label: 'Notable move',
    level: 'caution',
    applies: ({ dayChangePct }) => dayChangePct.abs().gte(NOTABLE_MOVE_PCT) && dayChangePct.abs().lt(LARGE_MOVE_PCT),
  },
  {
    code: 'VOLUME_SPIKE',
    label: 'Volume spike',
    level: 'caution',
    applies: ({ volumeRatio }) => volumeRatio.gte(VOLUME_SPIKE_RATIO),
  },
  {
    code: 'NEW_20_DAY_HIGH',
    label: 'New 20-day high',
    level: 'info',
    applies: ({ close, high20 }) => close.gt(high20),
  },
  {
    code: 'NEW_20_DAY_LOW',
    label: 'New 20-day low',
    level: 'info',
    applies: ({ close, low20 }) => close.lt(low20),
  },
];

/** Returns matching flags, highest level first (the order of the table above). */
export function evaluateFlags(facts: Facts): Flag[] {
  return FLAG_RULES.filter((rule) => rule.applies(facts)).map(({ code, label, level }) => ({ code, label, level }));
}
