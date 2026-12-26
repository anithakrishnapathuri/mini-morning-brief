import { IsISO8601, IsOptional, Matches } from 'class-validator';

const DATE_MESSAGE = 'date must be a real date in YYYY-MM-DD format, for example 2026-12-17';

export class BriefQueryDto {
  // Matches fixes the shape. IsISO8601 in strict mode rejects dates like 2026-02-30.
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: DATE_MESSAGE })
  @IsISO8601({ strict: true }, { message: DATE_MESSAGE })
  date?: string;
}
