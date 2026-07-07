import { IsString, IsOptional } from 'class-validator';

export class ImportFixtureDto {
  @IsOptional()
  @IsString()
  date?: string; // YYYY-MM-DD — the date to tag the imported records with

  @IsOptional()
  @IsString()
  fixture?: string; // fixture file name, defaults to 'raw-search-day-1'
}
