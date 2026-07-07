import { DataSource } from '../enums/data-source.enum';
import { ProductStatus } from '../enums/product-status.enum';
import { ProductLabel } from '../enums/product-label.enum';
import { OpportunityStatus } from '../enums/opportunity-status.enum';
import { Types } from 'mongoose';

// ─── Raw Record ──────────────────────────────────────────────────────────────

export interface IRawRecord {
  _id?: Types.ObjectId;
  source: DataSource;
  source_record_id: string;
  query: string;
  category?: string;
  collected_at: Date;
  payload: Record<string, unknown>;
  payload_hash: string;
  createdAt?: Date;
  updatedAt?: Date;
}

// ─── Product ─────────────────────────────────────────────────────────────────

export interface IProduct {
  _id?: Types.ObjectId;
  canonical_name: string;
  normalized_name: string;
  source: DataSource;
  platform_product_id: string;
  platform_shop_id: string;
  shop_name: string;
  shop_location?: string;
  category: string;
  url: string;
  image_url?: string;
  price: number;
  currency: string;
  rating: number;
  review_count: number;
  sold: number;
  historical_sold: number;
  created_at_source?: Date;
  first_seen_at: Date;
  last_seen_at: Date;
  status: ProductStatus;
  tags: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

// ─── Product Snapshot ─────────────────────────────────────────────────────────

export interface IProductSnapshot {
  _id?: Types.ObjectId;
  product_id: Types.ObjectId;
  source: DataSource;
  date: string; // YYYY-MM-DD
  price: number;
  rating: number;
  review_count: number;
  sold: number;
  historical_sold: number;
  liked_count?: number;
  stock?: number;
  raw_record_id?: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

// ─── Opportunity Metrics ──────────────────────────────────────────────────────

export interface IOpportunityMetrics {
  sold_growth_7d: number;
  review_growth_7d: number;
  velocity_score: number;
  quality_score: number;
  price_fit_score: number;
  saturation_penalty: number;
  content_score: number;
  freshness_score: number;
  tiktok_trend_score?: number;
  ad_signal_score?: number;
  affiliate_score?: number;
  google_trend_score?: number;
  risk_score?: number;
  rating: number;
  review_count: number;
  sold: number;
}

// ─── Opportunity ─────────────────────────────────────────────────────────────

export interface IOpportunity {
  _id?: Types.ObjectId;
  product_id: Types.ObjectId;
  date: string; // YYYY-MM-DD
  score: number;
  trend_score?: number;
  demand_score?: number;
  competition_score?: number;
  affiliate_score?: number;
  content_score?: number;
  risk_score?: number;
  metrics: IOpportunityMetrics;
  labels: ProductLabel[];
  reasons: string[];
  status: OpportunityStatus;
  createdAt?: Date;
  updatedAt?: Date;
}
