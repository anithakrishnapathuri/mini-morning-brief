import { buildBrief } from './brief.engine';
import type { DailyPrice, StockHistory } from './brief.types';

const BRIEF_DATE = '2026-12-17';

interface Scenario {
  symbol?: string;
  close?: number;
  volume?: number;
  /** Closes of the days before the brief date, newest first. */
  earlierCloses?: number[];
  earlierVolumes?: number[];
  date?: string;
}

/** 20 earlier days at close 100 (range 90 to 110) and volume 1000, unless a test says otherwise. */
function history(scenario: Scenario = {}): StockHistory {
  const earlierCloses = scenario.earlierCloses ?? [100, 110, 90, ...Array<number>(17).fill(100)];
  const earlier = earlierCloses.map((close, index) =>
    price(`earlier-${index}`, close, scenario.earlierVolumes?.[index] ?? 1000),
  );
  return {
    symbol: scenario.symbol ?? 'TEST',
    name: 'Test Ltd',
    sector: 'Testing',
    prices: [price(scenario.date ?? BRIEF_DATE, scenario.close ?? 100, scenario.volume ?? 1000), ...earlier],
  };
}

function price(date: string, close: number, volume: number): DailyPrice {
  return { date, close: String(close), volume: String(volume) };
}

function briefFor(scenario: Scenario) {
  const [brief] = buildBrief([history(scenario)], BRIEF_DATE);
  if (!brief) throw new Error('expected one brief');
  return brief;
}

function flagCodes(scenario: Scenario): string[] {
  return briefFor(scenario).flags.map((flag) => flag.code);
}

describe('facts', () => {
  it('calculates day change from the previous trading day', () => {
    expect(briefFor({ close: 103.2 }).facts?.dayChangePct.toNumber()).toBe(3.2);
    expect(briefFor({ close: 96 }).facts?.dayChangePct.toNumber()).toBe(-4);
  });

  it('divides volume by the average of the previous 20 days, leaving out the brief date', () => {
    const earlierVolumes = [...Array<number>(10).fill(500), ...Array<number>(10).fill(1500)];
    expect(briefFor({ volume: 2600, earlierVolumes }).facts?.volumeRatio.toNumber()).toBe(2.6);
  });

  it('takes the 20-day high and low from earlier closes, leaving out the brief date', () => {
    const facts = briefFor({ close: 150 }).facts;
    expect(facts?.high20.toNumber()).toBe(110);
    expect(facts?.low20.toNumber()).toBe(90);
  });

  it('ignores trading days older than the previous 20', () => {
    const earlierCloses = [...Array<number>(20).fill(100), 500];
    expect(briefFor({ earlierCloses }).facts?.high20.toNumber()).toBe(100);
  });
});

describe('flags', () => {
  it.each([
    [105, ['LARGE_MOVE']],
    [95, ['LARGE_MOVE']],
    [104.99, ['NOTABLE_MOVE']],
    [102, ['NOTABLE_MOVE']],
    [98, ['NOTABLE_MOVE']],
    [101.99, []],
    [98.01, []],
  ])('close %d after 100 gives %j', (close, expected) => {
    expect(flagCodes({ close })).toEqual(expected);
  });

  it('treats an exact 5% move as large where floating point would miss it', () => {
    // As plain numbers, (75.81 - 72.2) / 72.2 * 100 is 4.999999999999999.
    const earlierCloses = [72.2, 90, 60, ...Array<number>(17).fill(72.2)];
    expect(flagCodes({ close: 75.81, earlierCloses })).toEqual(['LARGE_MOVE']);
  });

  it('checks rules on exact values, not on the rounded numbers people see', () => {
    // 4.996% is shown as 5.00% but is still below 5%.
    expect(flagCodes({ close: 104.996 })).toEqual(['NOTABLE_MOVE']);
  });

  it.each([
    [2000, ['VOLUME_SPIKE']],
    [1999, []],
  ])('volume %d against an average of 1000 gives %j', (volume, expected) => {
    expect(flagCodes({ volume })).toEqual(expected);
  });

  it('flags a new high or low only when the close goes past it', () => {
    const near = (previous: number) => [previous, 110, 90, ...Array<number>(17).fill(100)];
    expect(flagCodes({ close: 110.01, earlierCloses: near(109) })).toEqual(['NEW_20_DAY_HIGH']);
    expect(flagCodes({ close: 110, earlierCloses: near(109) })).toEqual([]);
    expect(flagCodes({ close: 89.99, earlierCloses: near(91) })).toEqual(['NEW_20_DAY_LOW']);
    expect(flagCodes({ close: 90, earlierCloses: near(91) })).toEqual([]);
  });

  it('can give one stock several flags, highest level first', () => {
    expect(flagCodes({ close: 120, volume: 3000 })).toEqual(['LARGE_MOVE', 'VOLUME_SPIKE', 'NEW_20_DAY_HIGH']);
  });
});

describe('stocks without a full brief', () => {
  it('says "Not enough history" with 20 trading days, and gives no flags', () => {
    const brief = briefFor({ close: 120, earlierCloses: Array<number>(19).fill(100) });
    expect(brief).toMatchObject({
      status: 'not_enough_history',
      facts: null,
      flags: [],
      sentence: 'Not enough history',
    });
  });

  it('gives a full brief with exactly 21 trading days', () => {
    expect(briefFor({ earlierCloses: Array<number>(20).fill(100) }).status).toBe('ok');
  });

  it('handles a stock with no prices at all', () => {
    const [brief] = buildBrief([{ ...history(), prices: [] }], BRIEF_DATE);
    expect(brief?.status).toBe('not_enough_history');
  });

  it('does not present an older day as the brief date', () => {
    const brief = briefFor({ close: 120, date: '2026-12-16' });
    expect(brief).toMatchObject({ status: 'no_trade', facts: null, flags: [] });
    expect(brief.sentence).toBe(
      'TEST has no trading data for 17 Dec 2026. It last closed at ₹120.00 on 16 Dec 2026.',
    );
  });
});

describe('ordering', () => {
  it('sorts by highest flag level, then by size of day change in either direction', () => {
    const histories = [
      history({ symbol: 'NO_HISTORY', earlierCloses: [100] }),
      history({ symbol: 'NONE_SMALL', close: 100.5 }),
      history({ symbol: 'NONE_BIGGER', close: 98.5 }),
      history({ symbol: 'INFO', close: 111, earlierCloses: [110, ...Array<number>(19).fill(100)] }),
      history({ symbol: 'CAUTION_VOLUME', close: 100, volume: 5000 }),
      history({ symbol: 'CAUTION_UP', close: 103 }),
      history({ symbol: 'CAUTION_DOWN', close: 96 }),
      history({ symbol: 'CRITICAL_UP', close: 106 }),
      history({ symbol: 'CRITICAL_DOWN', close: 93 }),
    ];
    expect(buildBrief(histories, BRIEF_DATE).map((brief) => brief.symbol)).toEqual([
      'CRITICAL_DOWN',
      'CRITICAL_UP',
      'CAUTION_DOWN',
      'CAUTION_UP',
      'CAUTION_VOLUME',
      'INFO',
      'NONE_BIGGER',
      'NONE_SMALL',
      'NO_HISTORY',
    ]);
  });

  it('uses the symbol to settle an exact tie', () => {
    const histories = [history({ symbol: 'B', close: 101 }), history({ symbol: 'A', close: 99 })];
    expect(buildBrief(histories, BRIEF_DATE).map((brief) => brief.symbol)).toEqual(['A', 'B']);
  });
});

describe('sentence', () => {
  const flat = (close: number) => Array<number>(20).fill(close);

  it('matches the format in the assignment', () => {
    const brief = briefFor({ symbol: 'ALPHAENG', close: 1412.71, volume: 2600, earlierCloses: flat(1368.9) });
    expect(brief.sentence).toBe('ALPHAENG closed at ₹1,412.71, up 3.20%, on 2.6 times its 20-day average volume.');
  });

  it.each([
    [96, 'TEST closed at ₹96.00, down 4.00%, on 1.0 times its 20-day average volume.'],
    [100, 'TEST closed at ₹100.00, unchanged, on 1.0 times its 20-day average volume.'],
  ])('describes a close of %d', (close, expected) => {
    expect(briefFor({ close }).sentence).toBe(expected);
  });

  it('does not say "up 0.00%" for a tiny move', () => {
    const { sentence } = briefFor({ close: 30000.5, earlierCloses: flat(30000) });
    expect(sentence).toContain('up less than 0.01%');
  });
});
