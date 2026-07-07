import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  RankSnapshot,
  RankSnapshotDocument,
} from './schemas/rank-snapshot.schema';
import { UpsertRankSnapshotDto } from './dto/upsert-rank-snapshot.dto';

@Injectable()
export class RankSnapshotsService {
  private readonly logger = new Logger(RankSnapshotsService.name);

  constructor(
    @InjectModel(RankSnapshot.name)
    private readonly rankSnapshotModel: Model<RankSnapshotDocument>,
  ) {}

  /**
   * Idempotent daily upsert of a rank snapshot for a product ranking under a keyword.
   * Matches (product_id, keyword_id, date) compound unique index.
   */
  async upsert(
    dto: UpsertRankSnapshotDto,
  ): Promise<{ snapshot: RankSnapshotDocument; created: boolean }> {
    const productId = new Types.ObjectId(dto.product_id);
    const keywordId = new Types.ObjectId(dto.keyword_id);
    const rawRecordId = dto.raw_record_id
      ? new Types.ObjectId(dto.raw_record_id)
      : undefined;

    const result = await this.rankSnapshotModel.findOneAndUpdate(
      {
        product_id: productId,
        keyword_id: keywordId,
        date: dto.date,
      },
      {
        $set: {
          ...dto,
          product_id: productId,
          keyword_id: keywordId,
          raw_record_id: rawRecordId,
        },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
        runValidators: true,
        includeResultMetadata: true,
      },
    );

    const isRawResult = result && typeof result === 'object' && 'value' in result;
    const snapshot = isRawResult ? (result.value as RankSnapshotDocument) : (result as any);
    const created = isRawResult && (result as any).lastErrorObject
      ? !(result as any).lastErrorObject.updatedExisting
      : true;

    this.logger.debug(
      `[RankSnapshot] upsert product_id=${dto.product_id} keyword_id=${dto.keyword_id} date=${dto.date} rank=${dto.rank} created=${created}`,
    );

    return { snapshot, created };
  }

  /**
   * Fetch rank snapshots for a specific keyword on a specific date.
   */
  async findByKeywordAndDate(
    keywordId: string | Types.ObjectId,
    date: string,
  ): Promise<RankSnapshotDocument[]> {
    return this.rankSnapshotModel
      .find({
        keyword_id: new Types.ObjectId(keywordId),
        date,
      })
      .sort({ rank: 1 })
      .exec();
  }

  /**
   * Fetch rank snapshots for a specific product over a date range.
   */
  async findByProductAndDateRange(
    productId: string | Types.ObjectId,
    from: string,
    to: string,
  ): Promise<RankSnapshotDocument[]> {
    return this.rankSnapshotModel
      .find({
        product_id: new Types.ObjectId(productId),
        date: { $gte: from, $lte: to },
      })
      .sort({ date: 1 })
      .exec();
  }

  /**
   * Fetch rank snapshots for a product ranking under a keyword over a date range.
   */
  async findByProductAndKeywordAndDateRange(
    productId: string | Types.ObjectId,
    keywordId: string | Types.ObjectId,
    from: string,
    to: string,
  ): Promise<RankSnapshotDocument[]> {
    return this.rankSnapshotModel
      .find({
        product_id: new Types.ObjectId(productId),
        keyword_id: new Types.ObjectId(keywordId),
        date: { $gte: from, $lte: to },
      })
      .sort({ date: 1 })
      .exec();
  }

  /**
   * General find method with filters.
   */
  async find(filter: Record<string, any> = {}): Promise<RankSnapshotDocument[]> {
    const mongoFilter: Record<string, any> = {};

    if (filter.product_id) {
      mongoFilter.product_id = new Types.ObjectId(filter.product_id);
    }
    if (filter.keyword_id) {
      mongoFilter.keyword_id = new Types.ObjectId(filter.keyword_id);
    }
    if (filter.date) {
      mongoFilter.date = filter.date;
    }
    if (filter.platform) {
      mongoFilter.platform = filter.platform;
    }

    return this.rankSnapshotModel
      .find(mongoFilter)
      .sort({ date: -1, rank: 1 })
      .exec();
  }

  /**
   * Get document count.
   */
  async count(filter: Record<string, any> = {}): Promise<number> {
    const mongoFilter: Record<string, any> = {};
    if (filter.product_id) mongoFilter.product_id = new Types.ObjectId(filter.product_id);
    if (filter.keyword_id) mongoFilter.keyword_id = new Types.ObjectId(filter.keyword_id);
    if (filter.date) mongoFilter.date = filter.date;
    if (filter.platform) mongoFilter.platform = filter.platform;

    return this.rankSnapshotModel.countDocuments(mongoFilter).exec();
  }
}
