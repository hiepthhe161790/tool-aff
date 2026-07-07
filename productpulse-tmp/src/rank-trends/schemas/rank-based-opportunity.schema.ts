import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type RankBasedOpportunityDocument = RankBasedOpportunity & Document;

@Schema({
  collection: 'rank_based_opportunities',
  timestamps: true,
  versionKey: false,
})
export class RankBasedOpportunity {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  product_id: Types.ObjectId;

  @Prop({ type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ })
  date: string; // YYYY-MM-DD

  @Prop({ type: Number, required: true, min: 0, max: 10 })
  score: number;

  @Prop({ type: Number, required: true })
  product_momentum: number;

  @Prop({ type: Number, required: true })
  keyword_momentum: number;

  @Prop({ type: Number, required: true })
  price_fit_score: number;

  @Prop({ type: Number, required: true })
  rating_score: number;

  @Prop({ type: Number, required: true })
  content_potential_score: number;

  @Prop({ type: Number, required: true })
  saturation_penalty: number;

  @Prop({ type: [String], default: [] })
  reasons: string[];

  @Prop({ type: [String], default: [] })
  labels: string[];

  @Prop({ type: String, default: '' })
  ai_summary: string;

  @Prop({ type: [String], default: [] })
  content_angles: string[];

  @Prop({ type: [String], default: [] })
  warnings: string[];
}

export const RankBasedOpportunitySchema = SchemaFactory.createForClass(RankBasedOpportunity);

// Ensure one rank-based opportunity per product per day
RankBasedOpportunitySchema.index({ product_id: 1, date: 1 }, { unique: true });
RankBasedOpportunitySchema.index({ date: -1, score: -1 });
