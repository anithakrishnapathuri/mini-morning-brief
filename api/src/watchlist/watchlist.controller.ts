import { Body, Controller, Delete, Get, HttpCode, Param, Post } from '@nestjs/common';
import { Instrument } from '../instruments/instruments.service';
import { SymbolDto } from './symbol.dto';
import { WatchlistService } from './watchlist.service';

@Controller('watchlist')
export class WatchlistController {
  constructor(private readonly watchlist: WatchlistService) {}

  @Get()
  findAll(): Promise<Instrument[]> {
    return this.watchlist.findAll();
  }

  @Post()
  async add(@Body() { symbol }: SymbolDto): Promise<{ symbol: string }> {
    await this.watchlist.add(symbol);
    return { symbol };
  }

  @Delete(':symbol')
  @HttpCode(204)
  remove(@Param() { symbol }: SymbolDto): Promise<void> {
    return this.watchlist.remove(symbol);
  }
}
