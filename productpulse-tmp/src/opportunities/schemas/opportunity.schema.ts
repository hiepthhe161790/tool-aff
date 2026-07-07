import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { OpportunityStatus } from '../../common/enums/opportunity-status.enum';
import { ProductLabel } from '../../common/enums/product-label.enum';

export type OpportunityDocument = Opportunity & Document;

/**
 * Embedded metrics sub-document.
 * Stored inline for query efficiency — no join needed for scoring views.
 */
@Schema({ _id: false, versionKey: false })
export class OpportunityMetrics {
  @Prop({ type: Number, required: true })
  sold_growth_7d: number;

  @Prop({ type: Number, required: true })
  review_growth_7d: number;

  @Prop({ type: Number, required: true })
  velocity_score: number;

  @Prop({ type: Number, required: true })
  quality_score: number;

  @Prop({ type: Number, required: true })
  price_fit_score: number;

  @Prop({ type: Number, required: true })
  saturation_penalty: number;

  @Prop({ type: Number, required: true })
  content_score: number;

  @Prop({ type: Number, required: true })
  freshness_score: number;

  @Prop({ type: Number })
  tiktok_trend_score?: number;

  @Prop({ type: Number })
  ad_signal_score?: number;

  @Prop({ type: Number })
  affiliate_score?: number;

  @Prop({ type: Number })
  google_trend_score?: number;

  @Prop({ type: Number })
  risk_score?: number;

  @Prop({ type: Number, required: true })
  rating: number;

  @Prop({ type: Number, required: true })
  review_count: number;

  @Prop({ type: Number, required: true })
  sold: number;
}

export const OpportunityMetricsSchema =
  SchemaFactory.createForClass(OpportunityMetrics);

@Schema({
  collection: 'opportunities',
  timestamps: true,
  versionKey: false,
})
export class Opportunity {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  product_id: Types.ObjectId;

  /**
   * ISO date string YYYY-MM-DD — matches snapshot date for easy joins.
   */
  @Prop({ type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ })
  date: string;

  /** Composite opportunity score 0–10 */
  @Prop({ type: Number, required: true, min: 0, max: 10 })
  score: number;

  @Prop({ type: Number })
  trend_score?: number;

  @Prop({ type: Number })
  demand_score?: number;

  @Prop({ type: Number })
  competition_score?: number;

  @Prop({ type: Number })
  affiliate_score?: number;

  @Prop({ type: Number })
  content_score?: number;

  @Prop({ type: Number })
  risk_score?: number;

  @Prop({ type: OpportunityMetricsSchema, required: true })
  metrics: OpportunityMetrics;

  @Prop({ type: [String], enum: ProductLabel, default: [] })
  labels: ProductLabel[];

  /** Human-readable reasons in Vietnamese, for Telegram/dashboard display */
  @Prop({ type: [String], default: [] })
  reasons: string[];

  @Prop({
    type: String,
    enum: OpportunityStatus,
    default: OpportunityStatus.NEW,
  })
  status: OpportunityStatus;
}

export const OpportunitySchema = SchemaFactory.createForClass(Opportunity);

// ─── Indexes ─────────────────────────────────────────────────────────────────
// Primary leaderboard query: top scoring for a date
OpportunitySchema.index(
  { date: -1, score: -1 },
  { name: 'idx_date_score' },
);

// Unique: one opportunity record per product per day
OpportunitySchema.index(
  { product_id: 1, date: 1 },
  { unique: true, name: 'idx_product_date_unique' },
);

// For status-filtered leaderboard
OpportunitySchema.index(
  { status: 1, score: -1 },
  { name: 'idx_status_score' },
);
