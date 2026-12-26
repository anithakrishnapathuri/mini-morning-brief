import { Injectable, NotFoundException } from '@nestjs/common';
import { buildBrief } from './brief.engine';
import { BriefRepository } from './brief.repository';
import type { Facts, StockBrief } from './brief.types';

export interface FactsResponse {
  close: number;
  dayChangePct: number;
  volumeRatio: number;
  high20: number;
  low20: number;
}

export interface BriefResponse {
  date: string;
  latestDate: string;
  stocks: (Omit<StockBrief, 'facts'> & { facts: FactsResponse | null })[];
}

@Injectable()
export class BriefService {
  constructor(private readonly repository: BriefRepository) {}

  async getBrief(requestedDate?: string): Promise<BriefResponse> {
    const latestDate = await this.repository.latestDate();
    if (!latestDate) {
      throw new NotFoundException('No market data has been imported yet');
    }
    const date = requestedDate ?? latestDate;
    if (!(await this.repository.hasDataFor(date))) {
      throw new NotFoundException(`No market data for ${date}. The latest date is ${latestDate}`);
    }

    const stocks = buildBrief(await this.repository.watchlistHistories(date), date);
    return {
      date,
      latestDate,
      stocks: stocks.map((stock) => ({ ...stock, facts: stock.facts && roundFacts(stock.facts) })),
    };
  }
}

function roundFacts(facts: Facts): FactsResponse {
  return {
    close: facts.close.toNumber(),
    dayChangePct: facts.dayChangePct.toDecimalPlaces(2).toNumber(),
    volumeRatio: facts.volumeRatio.toDecimalPlaces(2).toNumber(),
    high20: facts.high20.toNumber(),
    low20: facts.low20.toNumber(),
  };
}
