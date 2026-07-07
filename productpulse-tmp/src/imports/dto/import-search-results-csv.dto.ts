import { IsOptional, IsString, Matches } from 'class-validator';

export class ImportSearchResultsCsvDto {
  @IsString()
  platform: string;

  @IsString()
  keyword: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'date must be in YYYY-MM-DD format',
  })
  date?: string;

  @IsString()
  csv: string;
}
