import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type RankSnapshotDocument = RankSnapshot & Document;

@Schema({
  collection: 'rank_snapshots',
  timestamps: false,
  versionKey: false,
})
export class RankSnapshot {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  product_id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Keyword', required: true })
  keyword_id: Types.ObjectId;

  @Prop({ type: String, required: true, default: 'shopee' })
  platform: string;

  /**
   * ISO date string YYYY-MM-DD. Stored as string for human-readability
   * and to make the unique index intuitive.
   */
  @Prop({ type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ })
  date: string;

  @Prop({ type: Number, required: true, min: 1 })
  rank: number;

  @Prop({ type: Number, required: true, min: 1 })
  page: number;

  @Prop({ type: Number, required: true, min: 1 })
  position: number;

  @Prop({ type: Number, required: true, min: 0 })
  price: number;

  @Prop({ type: Number, required: true, min: 0, max: 5 })
  rating: number;

  @Prop({ type: Number, default: 0 })
  discount: number;

  @Prop({ type: String })
  search_result_url?: string;

  @Prop({ type: Types.ObjectId, ref: 'RawRecord' })
  raw_record_id?: Types.ObjectId;

  @Prop({ type: Date, required: true, default: Date.now })
  collected_at: Date;
}

export const RankSnapshotSchema = SchemaFactory.createForClass(RankSnapshot);

// Unique compound index: one snapshot per product per keyword per day — idempotent upsert
RankSnapshotSchema.index(
  { product_id: 1, keyword_id: 1, date: 1 },
  { unique: true, name: 'idx_product_keyword_date_unique' },
);

// Index for ranking trends: get results for a keyword, sorted by date and rank
RankSnapshotSchema.index(
  { keyword_id: 1, date: -1, rank: 1 },
  { name: 'idx_keyword_date_rank' },
);

// Index for product rank history across keywords
RankSnapshotSchema.index(
  { product_id: 1, date: -1 },
  { name: 'idx_product_date' },
);
