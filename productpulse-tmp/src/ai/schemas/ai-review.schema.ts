import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AIReviewDocument = AIReview & Document;

@Schema({
  collection: 'ai_reviews',
  timestamps: true,
  versionKey: false,
})
export class AIReview {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  product_id: Types.ObjectId;

  /**
   * ISO date string YYYY-MM-DD
   */
  @Prop({ type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ })
  date: string;

  @Prop({ type: Number, required: true, min: 0, max: 10 })
  pain_point_score: number;

  @Prop({ type: Number, required: true, min: 0, max: 10 })
  viral_score: number;

  @Prop({ type: Number, required: true, min: 0, max: 10 })
  content_angle_score: number;

  @Prop({ type: Number, required: true, min: 0, max: 10 })
  saturation_risk: number;

  @Prop({ type: String, required: true })
  summary: string;

  @Prop({ type: [String], default: [] })
  content_angles: string[];

  @Prop({ type: [String], default: [] })
  warnings: string[];
}

export const AIReviewSchema = SchemaFactory.createForClass(AIReview);

// Unique index: one AI review per product per day
AIReviewSchema.index(
  { product_id: 1, date: 1 },
  { unique: true, name: 'idx_product_date_ai_unique' },
);
