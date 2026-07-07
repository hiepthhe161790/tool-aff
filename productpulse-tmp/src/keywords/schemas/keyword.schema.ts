import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type KeywordDocument = Keyword & Document;

@Schema({
  collection: 'keywords',
  timestamps: true,
  versionKey: false,
})
export class Keyword {
  @Prop({ type: String, required: true, trim: true })
  keyword: string;

  @Prop({ type: String, required: true, trim: true })
  category: string;

  @Prop({ type: String, required: true, default: 'shopee', trim: true })
  platform: string;

  @Prop({ type: Boolean, required: true, default: true })
  enabled: boolean;

  @Prop({ type: Number, required: true, default: 1 })
  priority: number;

  @Prop({ type: Number, required: true, default: 100 })
  crawl_limit: number;
}

export const KeywordSchema = SchemaFactory.createForClass(Keyword);

// Unique compound index: one keyword entry per platform
KeywordSchema.index(
  { platform: 1, keyword: 1 },
  { unique: true, name: 'idx_platform_keyword_unique' },
);

// Index for crawler matching: find enabled keywords sorted by priority (high to low)
KeywordSchema.index(
  { enabled: 1, priority: -1 },
  { name: 'idx_enabled_priority' },
);
