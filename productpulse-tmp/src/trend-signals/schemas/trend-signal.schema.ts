import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type TrendSignalDocument = TrendSignal & Document;

@Schema({
  collection: 'trend_signals',
  timestamps: true,
  versionKey: false,
})
export class TrendSignal {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  product_id: Types.ObjectId;

  @Prop({ type: String, required: true })
  source: string;

  /**
   * ISO Date string YYYY-MM-DD
   */
  @Prop({ type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ })
  date: string;

  @Prop({ type: Number, required: true, min: 0, max: 100 })
  search_volume_score: number;

  @Prop({ type: String, default: '' })
  keyword: string;
}

export const TrendSignalSchema = SchemaFactory.createForClass(TrendSignal);

TrendSignalSchema.index(
  { product_id: 1, source: 1, date: 1 },
  { unique: true, name: 'idx_trend_product_source_date_unique' },
);
