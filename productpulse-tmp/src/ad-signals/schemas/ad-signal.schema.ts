import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AdSignalDocument = AdSignal & Document;

@Schema({
  collection: 'ad_signals',
  timestamps: true,
  versionKey: false,
})
export class AdSignal {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  product_id: Types.ObjectId;

  @Prop({ type: String, required: true })
  source: string;

  @Prop({ type: String, default: '' })
  advertiser_name: string;

  @Prop({ type: String, required: true })
  ad_id: string;

  @Prop({ type: String, default: '' })
  ad_url: string;

  @Prop({ type: String, default: '' })
  creative_text: string;

  @Prop({ type: Date, required: true })
  first_seen_at: Date;

  @Prop({ type: Date, required: true })
  last_seen_at: Date;

  @Prop({ type: Number, default: 1 })
  active_days: number;

  @Prop({ type: Boolean, default: true })
  is_active: boolean;

  @Prop({ type: String, default: '' })
  landing_url: string;

  @Prop({ type: String, default: '' })
  detected_product_name: string;
}

export const AdSignalSchema = SchemaFactory.createForClass(AdSignal);

AdSignalSchema.index(
  { source: 1, ad_id: 1, product_id: 1 },
  { unique: true, name: 'idx_ad_source_id_product_unique' },
);
