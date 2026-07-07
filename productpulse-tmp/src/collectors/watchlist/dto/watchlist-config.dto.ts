import { IsString, IsArray, ValidateNested, IsBoolean, IsNumber, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class WatchlistItemDto {
  @IsString()
  keyword: string;

  @IsString()
  category: string;

  @IsBoolean()
  enabled: boolean;

  @IsOptional()
  @IsNumber()
  limit_per_day?: number;
}

export class UpdateWatchlistDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WatchlistItemDto)
  keywords: WatchlistItemDto[];
}
