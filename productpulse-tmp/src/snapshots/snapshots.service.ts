import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  ProductSnapshot,
  ProductSnapshotDocument,
} from './schemas/product-snapshot.schema';
import { DataSource } from '../common/enums/data-source.enum';

export interface UpsertSnapshotDto {
  product_id: Types.ObjectId;
  source: DataSource;
  date: string; // YYYY-MM-DD
  price: number;
  rating: number;
  review_count: number;
  sold: number;
  historical_sold: number;
  liked_count?: number;
  stock?: number;
  raw_record_id?: Types.ObjectId;
  commission_rate?: number;
}

@Injectable()
export class SnapshotsService {
  private readonly logger = new Logger(SnapshotsService.name);

  constructor(
    @InjectModel(ProductSnapshot.name)
    private readonly snapshotModel: Model<ProductSnapshotDocument>,
  ) {}

  /**
   * Upsert daily snapshot for a product.
   * Idempotent: running the same (product_id + date) twice does NOT create
   * a duplicate — the unique index + findOneAndUpdate upsert guarantees this.
   * Returns the snapshot and whether it was newly created.
   */
  async upsert(
    dto: UpsertSnapshotDto,
  ): Promise<{ snapshot: ProductSnapshotDocument; created: boolean }> {
    const result = await this.snapshotModel.findOneAndUpdate(
      { product_id: dto.product_id, date: dto.date },
      { $set: dto },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
        runValidators: true,
      },
    );

    const snapshot = result!;
    const created = (snapshot as any).$isNew === true;

    this.logger.debug(
      `[Snapshot] upsert product_id=${dto.product_id} date=${dto.date} review=${dto.review_count} sold=${dto.sold}`,
    );

    return { snapshot, created };
  }

  /**
   * Fetch snapshot for a specific product on a specific date.
   * Used by scoring engine to retrieve today vs N days ago.
   */
  async findByProductAndDate(
    productId: Types.ObjectId,
    date: string,
  ): Promise<ProductSnapshotDocument | null> {
    return this.snapshotModel
      .findOne({ product_id: productId, date })
      .exec();
  }

  /**
   * Fetch snapshots for a product over a date range, sorted ascending.
   * Used to build growth time-series.
   */
  async findByProductAndDateRange(
    productId: Types.ObjectId,
    from: string,
    to: string,
  ): Promise<ProductSnapshotDocument[]> {
    return this.snapshotModel
      .find({
        product_id: productId,
        date: { $gte: from, $lte: to },
      })
      .sort({ date: 1 })
      .exec();
  }

  /**
   * Get snapshots for all products on a specific date.
   * Used by scoring engine for bulk processing.
   */
  async findByDate(
    date: string,
    source?: DataSource,
  ): Promise<ProductSnapshotDocument[]> {
    const filter: Record<string, unknown> = { date };
    if (source) filter['source'] = source;
    return this.snapshotModel.find(filter).exec();
  }

  async count(filter: Record<string, unknown> = {}): Promise<number> {
    return this.snapshotModel.countDocuments(filter).exec();
  }
}
