import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Product, ProductDocument } from './schemas/product.schema';
import { DataSource } from '../common/enums/data-source.enum';
import { ProductStatus } from '../common/enums/product-status.enum';

export interface UpsertProductDto {
  canonical_name: string;
  normalized_name: string;
  source: DataSource;
  platform_product_id: string;
  platform_shop_id: string;
  shop_name: string;
  shop_location?: string;
  category: string;
  url: string;
  image_url?: string;
  price: number;
  currency?: string;
  rating: number;
  review_count: number;
  sold: number;
  historical_sold: number;
  created_at_source?: Date;
  first_seen_at?: Date;
  last_seen_at: Date;
  tags?: string[];
}

export interface FindProductsQuery {
  source?: DataSource;
  category?: string;
  q?: string;
  limit?: number;
  cursor?: string;
}

@Injectable()
export class ProductsService {
  private readonly logger = new Logger(ProductsService.name);

  constructor(
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,
  ) {}

  /**
   * Upsert product by the unique key (source + platform_product_id).
   * - First time: creates with first_seen_at = now.
   * - Subsequent: updates mutable fields, preserves first_seen_at.
   * Returns the product and whether it was newly created.
   */
  async upsert(
    dto: UpsertProductDto,
  ): Promise<{ product: ProductDocument; created: boolean }> {
    const now = new Date();

    const result = await this.productModel.findOneAndUpdate(
      { source: dto.source, platform_product_id: dto.platform_product_id },
      {
        $set: {
          canonical_name: dto.canonical_name,
          normalized_name: dto.normalized_name,
          platform_shop_id: dto.platform_shop_id,
          shop_name: dto.shop_name,
          shop_location: dto.shop_location,
          category: dto.category,
          url: dto.url,
          image_url: dto.image_url,
          price: dto.price,
          currency: dto.currency ?? 'VND',
          rating: dto.rating,
          review_count: dto.review_count,
          sold: dto.sold,
          historical_sold: dto.historical_sold,
          created_at_source: dto.created_at_source,
          last_seen_at: dto.last_seen_at,
          status: ProductStatus.ACTIVE,
          tags: dto.tags ?? [],
        },
        // Only set first_seen_at on insert, never overwrite on update
        $setOnInsert: {
          first_seen_at: dto.first_seen_at ?? now,
        },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
        runValidators: true,
      },
    );

    const product = result!;
    const created = (product as any).$isNew === true;

    this.logger.debug(
      `[Product] upsert source=${dto.source} pid=${dto.platform_product_id} name="${dto.canonical_name}"`,
    );

    return { product, created };
  }

  async findById(id: string | Types.ObjectId): Promise<ProductDocument | null> {
    return this.productModel.findById(id).exec();
  }

  async findByPlatformProductId(source: DataSource, platformProductId: string): Promise<ProductDocument | null> {
    return this.productModel.findOne({ source, platform_product_id: platformProductId }).exec();
  }

  async find(query: FindProductsQuery): Promise<ProductDocument[]> {
    const filter: Record<string, unknown> = {};

    if (query.source) filter['source'] = query.source;
    if (query.category) filter['category'] = query.category;
    if (query.q) {
      filter['normalized_name'] = { $regex: query.q.toLowerCase(), $options: 'i' };
    }

    const limit = Math.min(query.limit ?? 50, 200);
    const mongoQuery = this.productModel
      .find(filter)
      .sort({ last_seen_at: -1 })
      .limit(limit);

    if (query.cursor) {
      mongoQuery.where('_id').lt(new Types.ObjectId(query.cursor) as any);
    }

    return mongoQuery.exec();
  }

  async count(filter: Record<string, unknown> = {}): Promise<number> {
    return this.productModel.countDocuments(filter).exec();
  }
}
