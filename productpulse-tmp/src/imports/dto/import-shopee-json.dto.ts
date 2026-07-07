import { IsString, IsOptional, IsArray, ValidateNested, IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class ShopeeJsonItemDto {
  @IsString()
  name: string;

  @IsNumber()
  @Min(0)
  price: number; // in VND (raw, e.g. 189000)

  @IsOptional()
  @IsNumber()
  rating?: number;

  @IsOptional()
  @IsNumber()
  review_count?: number;

  @IsOptional()
  @IsNumber()
  sold?: number;

  @IsOptional()
  @IsNumber()
  historical_sold?: number;

  @IsOptional()
  @IsString()
  shop_name?: string;

  @IsOptional()
  @IsString()
  shop_location?: string;

  @IsOptional()
  @IsString()
  url?: string;

  @IsOptional()
  @IsString()
  image_url?: string;

  @IsOptional()
  @IsString()
  platform_product_id?: string;

  @IsOptional()
  @IsString()
  platform_shop_id?: string;
}

export class ImportShopeeJsonDto {
  @IsOptional()
  @IsString()
  date?: string; // YYYY-MM-DD, defaults to today

  @IsOptional()
  @IsString()
  category?: string; // e.g. 'health', 'household'

  @IsOptional()
  @IsString()
  query?: string; // keyword used to find these items

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ShopeeJsonItemDto)
  items: ShopeeJsonItemDto[];
}
