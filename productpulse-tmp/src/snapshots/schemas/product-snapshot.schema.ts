import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { DataSource } from '../../common/enums/data-source.enum';

export type ProductSnapshotDocument = ProductSnapshot & Document;

@Schema({
  collection: 'product_snapshots',
  timestamps: true,
  versionKey: false,
})
export class ProductSnapshot {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  product_id: Types.ObjectId;

  @Prop({
    type: String,
    enum: DataSource,
    required: true,
  })
  source: DataSource;

  /**
   * ISO date string YYYY-MM-DD. Stored as string for human-readability
   * and to make the unique index intuitive.
   */
  @Prop({ type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ })
  date: string;

  @Prop({ type: Number, required: true, min: 0 })
  price: number;

  @Prop({ type: Number, required: true, min: 0, max: 5 })
  rating: number;

  @Prop({ type: Number, required: true, min: 0 })
  review_count: number;

  @Prop({ type: Number, required: true, min: 0 })
  sold: number;

  @Prop({ type: Number, default: 0, min: 0 })
  historical_sold: number;

  @Prop({ type: Number, default: 0, min: 0 })
  liked_count: number;

  @Prop({ type: Number })
  stock?: number;

  @Prop({ type: Types.ObjectId, ref: 'RawRecord' })
  raw_record_id?: Types.ObjectId;

  @Prop({ type: Number, default: 0.05 })
  commission_rate?: number;
}

export const ProductSnapshotSchema =
  SchemaFactory.createForClass(ProductSnapshot);

// ─── Indexes ─────────────────────────────────────────────────────────────────
// Unique: one snapshot per product per day — idempotent upsert
ProductSnapshotSchema.index(
  { product_id: 1, date: 1 },
  { unique: true, name: 'idx_product_date_unique' },
);

// For time-series queries: all snapshots for a given date
ProductSnapshotSchema.index(
  { date: -1, source: 1 },
  { name: 'idx_date_source' },
);

// For leaderboard queries
ProductSnapshotSchema.index({ review_count: -1 }, { name: 'idx_review_count' });
ProductSnapshotSchema.index({ sold: -1 }, { name: 'idx_sold' });
