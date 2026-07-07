import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { DataSource } from '../../common/enums/data-source.enum';
import { ProductStatus } from '../../common/enums/product-status.enum';

export type ProductDocument = Product & Document;

@Schema({
  collection: 'products',
  timestamps: true,
  versionKey: false,
})
export class Product {
  @Prop({ type: String, required: true })
  canonical_name: string;

  @Prop({ type: String, required: true, lowercase: true, trim: true })
  normalized_name: string;

  @Prop({
    type: String,
    enum: DataSource,
    required: true,
  })
  source: DataSource;

  @Prop({ type: String, required: true })
  platform_product_id: string;

  @Prop({ type: String, required: true })
  platform_shop_id: string;

  @Prop({ type: String, required: true })
  shop_name: string;

  @Prop({ type: String })
  shop_location?: string;

  @Prop({ type: String, required: true })
  category: string;

  @Prop({ type: String, required: true })
  url: string;

  @Prop({ type: String })
  image_url?: string;

  @Prop({ type: Number, required: true, min: 0 })
  price: number;

  @Prop({ type: String, default: 'VND' })
  currency: string;

  @Prop({ type: Number, required: true, min: 0, max: 5 })
  rating: number;

  @Prop({ type: Number, required: true, min: 0 })
  review_count: number;

  @Prop({ type: Number, required: true, min: 0 })
  sold: number;

  @Prop({ type: Number, default: 0, min: 0 })
  historical_sold: number;

  @Prop({ type: Date })
  created_at_source?: Date;

  @Prop({ type: Date, required: true })
  first_seen_at: Date;

  @Prop({ type: Date, required: true })
  last_seen_at: Date;

  @Prop({
    type: String,
    enum: ProductStatus,
    default: ProductStatus.ACTIVE,
  })
  status: ProductStatus;

  @Prop({ type: [String], default: [] })
  tags: string[];
}

export const ProductSchema = SchemaFactory.createForClass(Product);

// ─── Indexes ─────────────────────────────────────────────────────────────────
// Unique: one product record per source + platform id
ProductSchema.index(
  { source: 1, platform_product_id: 1 },
  { unique: true, name: 'idx_source_platform_id_unique' },
);

// For normalized name search
ProductSchema.index({ normalized_name: 1 }, { name: 'idx_normalized_name' });

// For category browsing with recency sort
ProductSchema.index(
  { category: 1, last_seen_at: -1 },
  { name: 'idx_category_last_seen' },
);

// For sorting by review count
ProductSchema.index({ review_count: -1 }, { name: 'idx_review_count' });

// For sorting by sold
ProductSchema.index({ sold: -1 }, { name: 'idx_sold' });
