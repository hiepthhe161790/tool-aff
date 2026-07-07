import { IsString, IsOptional } from 'class-validator';

export class ImportShopeeCsvDto {
  @IsOptional()
  @IsString()
  date?: string; // YYYY-MM-DD, defaults to today

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  query?: string;

  /**
   * CSV string with header row.
   * Expected columns (flexible order, detected from header):
   *   name, price, rating, review_count, sold, historical_sold,
   *   shop_name, shop_location, url, image_url
   *
   * Example:
   *   name,price,rating,review_count,sold,historical_sold,shop_name
   *   May massage dau goi,189000,4.7,200,500,1800,Khoe Moi Ngay
   */
  @IsString()
  csv: string;
}
