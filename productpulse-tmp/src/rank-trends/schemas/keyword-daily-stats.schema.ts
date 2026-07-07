import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type KeywordDailyStatsDocument = KeywordDailyStats & Document;

@Schema({
  collection: 'keyword_daily_stats',
  timestamps: true,
  versionKey: false,
})
export class KeywordDailyStats {
  @Prop({ type: Types.ObjectId, ref: 'Keyword', required: true })
  keyword_id: Types.ObjectId;

  @Prop({ type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ })
  date: string; // YYYY-MM-DD

  @Prop({ type: Number, required: true })
  tracked_products: number;

  @Prop({ type: Number, required: true })
  new_products: number;

  @Prop({ type: Number, required: true })
  avg_rank_change: number;

  @Prop({ type: Number, required: true })
  top_mover_count: number;

  @Prop({ type: Number, required: true })
  keyword_momentum: number;
}

export const KeywordDailyStatsSchema = SchemaFactory.createForClass(KeywordDailyStats);

// Compound unique constraint on (keyword_id, date) to prevent duplicates on recalculation
KeywordDailyStatsSchema.index({ keyword_id: 1, date: 1 }, { unique: true });
KeywordDailyStatsSchema.index({ date: -1, keyword_momentum: -1 });
