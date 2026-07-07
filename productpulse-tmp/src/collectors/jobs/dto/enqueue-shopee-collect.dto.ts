import { IsDateString, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class EnqueueShopeeCollectDto {
  @IsOptional()
  @IsString({ each: true })
  keywords?: string[];

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(200)
  limit_per_keyword?: number;

  @IsOptional()
  @IsDateString()
  date?: string; // YYYY-MM-DD, defaults to today
}
