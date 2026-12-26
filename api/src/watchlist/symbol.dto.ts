import { Transform } from 'class-transformer';
import { Matches } from 'class-validator';

/** Used for both the POST body and the DELETE path, so "alphaeng" works in each. */
export class SymbolDto {
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @Matches(/^[A-Z0-9&-]{1,20}$/, { message: 'symbol must be 1 to 20 letters or digits, for example ALPHAENG' })
  symbol: string;
}
