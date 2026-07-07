import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateKeywordDto {
  @IsString()
  keyword: string;

  @IsString()
  category: string;

  @IsString()
  @IsOptional()
  platform?: string;

  @IsBoolean()
  @IsOptional()
  enabled?: boolean;

  @IsInt()
  @Min(1)
  @IsOptional()
  priority?: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  crawl_limit?: number;
}
