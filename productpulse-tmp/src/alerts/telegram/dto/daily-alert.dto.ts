import { IsDateString, IsOptional, IsInt, Min, Max, IsNumber } from 'class-validator';

export class DailyAlertDto {
  @IsDateString()
  date: string; // YYYY-MM-DD

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 10;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(10)
  min_score?: number = 0;
}
