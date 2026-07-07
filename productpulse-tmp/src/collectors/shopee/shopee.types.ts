/**
 * Shopee raw item payload from search API.
 * Field names match Shopee's public search/discovery endpoint.
 * This is a simplified subset — only fields we actually use.
 */
export interface ShopeeRawItem {
  itemid: string;
  shopid: string;
  name: string;
  price: number;
  rating_star: number;
  cmt_count: number; // review count
  sold: number;
  historical_sold: number;
  liked_count: number;
  shop_name: string;
  shop_location: string;
  image: string;
  url: string;
}

/**
 * The raw search response payload from Shopee.
 * Stored as-is in raw_records.payload for future re-normalization.
 */
export interface ShopeeRawSearchPayload {
  source: string;
  query: string;
  category?: string;
  collected_at: string; // ISO string
  items: ShopeeRawItem[];
}

/**
 * Configuration for a single Shopee search query.
 * Populated from environment/config watchlist.
 */
export interface ShopeeQueryConfig {
  keyword: string;
  category: string;
  limit_per_keyword: number;
  enabled: boolean;
}
