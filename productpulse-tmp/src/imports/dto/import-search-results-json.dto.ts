import {
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class SearchResultItemDto {
  @IsInt()
  @Min(1)
  rank: number;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  url?: string;

  @IsOptional()
  @IsString()
  image_url?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  discount?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  rating?: number;

  @IsOptional()
  @IsString()
  shop_name?: string;

  @IsOptional()
  @IsString()
  location?: string;
}

export class ImportSearchResultsJsonDto {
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

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SearchResultItemDto)
  items: SearchResultItemDto[];
}
