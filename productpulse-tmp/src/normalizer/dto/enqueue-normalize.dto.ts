import { IsEnum, IsDateString, IsOptional } from 'class-validator';
import { DataSource } from '../../common/enums/data-source.enum';

export class EnqueueNormalizeDto {
  @IsEnum(DataSource)
  source: DataSource;

  @IsOptional()
  @IsDateString()
  date?: string; // YYYY-MM-DD, defaults to today
}
