import { Types } from 'mongoose';
import { UpsertProductDto } from '../../products/products.service';
import { UpsertSnapshotDto } from '../../snapshots/snapshots.service';
import { ShopeeRawItem } from '../../collectors/shopee/shopee.types';
import { DataSource } from '../../common/enums/data-source.enum';

/**
 * Maps a raw Shopee item payload to standard Product format.
 * platform_product_id is constructed as shopid_itemid to ensure global uniqueness.
 */
export function mapShopeeItemToProduct(
  item: ShopeeRawItem,
  category: string,
  collectedAt: Date,
): UpsertProductDto {
  const platform_product_id = `${item.shopid}_${item.itemid}`;
  return {
    canonical_name: item.name,
    normalized_name: item.name.toLowerCase().trim(),
    source: DataSource.SHOPEE,
    platform_product_id,
    platform_shop_id: item.shopid,
    shop_name: item.shop_name,
    shop_location: item.shop_location,
    category: category || 'general',
    url: item.url,
    image_url: item.image,
    price: item.price,
    currency: 'VND',
    rating: item.rating_star,
    review_count: item.cmt_count,
    sold: item.sold,
    historical_sold: item.historical_sold,
    last_seen_at: collectedAt,
  };
}

/**
 * Maps a raw Shopee item payload to standard ProductSnapshot format.
 */
export function mapShopeeItemToSnapshot(
  item: ShopeeRawItem,
  productId: Types.ObjectId,
  dateStr: string, // YYYY-MM-DD
  rawRecordId?: Types.ObjectId,
): UpsertSnapshotDto {
  return {
    product_id: productId,
    source: DataSource.SHOPEE,
    date: dateStr,
    price: item.price,
    rating: item.rating_star,
    review_count: item.cmt_count,
    sold: item.sold,
    historical_sold: item.historical_sold,
    liked_count: item.liked_count,
    raw_record_id: rawRecordId,
  };
}
