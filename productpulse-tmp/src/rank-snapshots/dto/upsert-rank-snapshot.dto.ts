import {
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class UpsertRankSnapshotDto {
  @IsString()
  product_id: string;

  @IsString()
  keyword_id: string;

  @IsString()
  @IsOptional()
  platform?: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'date must be in YYYY-MM-DD format',
  })
  date: string;

  @IsInt()
  @Min(1)
  rank: number;

  @IsInt()
  @Min(1)
  page: number;

  @IsInt()
  @Min(1)
  position: number;

  @IsNumber()
  @Min(0)
  price: number;

  @IsNumber()
  @Min(0)
  @Max(5)
  rating: number;

  @IsInt()
  @Min(0)
  @IsOptional()
  discount?: number;

  @IsString()
  @IsOptional()
  search_result_url?: string;

  @IsString()
  @IsOptional()
  raw_record_id?: string;

  @IsOptional()
  collected_at?: Date;
}
