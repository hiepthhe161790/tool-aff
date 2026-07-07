import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as crypto from 'crypto';
import { RawRecord, RawRecordDocument } from './schemas/raw-record.schema';
import { DataSource } from '../common/enums/data-source.enum';

export interface CreateRawRecordDto {
  source: DataSource;
  source_record_id: string;
  query: string;
  category?: string;
  collected_at: Date;
  payload: Record<string, unknown>;
}

@Injectable()
export class RawRecordsService {
  private readonly logger = new Logger(RawRecordsService.name);

  constructor(
    @InjectModel(RawRecord.name)
    private readonly rawRecordModel: Model<RawRecordDocument>,
  ) {}

  /**
   * Compute SHA-256 hash of the payload for deduplication.
   */
  static computePayloadHash(payload: Record<string, unknown>): string {
    const json = JSON.stringify(payload, Object.keys(payload).sort());
    return crypto.createHash('sha256').update(json).digest('hex');
  }

  /**
   * Upsert a raw record. If a record with the same payload_hash already
   * exists, skip insert to avoid storing duplicates.
   * Returns the record and whether it was newly created.
   */
  async upsertByHash(
    dto: CreateRawRecordDto,
  ): Promise<{ record: RawRecordDocument; created: boolean }> {
    const payload_hash = RawRecordsService.computePayloadHash(dto.payload);

    const existing = await this.rawRecordModel
      .findOne({ payload_hash })
      .exec();

    if (existing) {
      return { record: existing, created: false };
    }

    const record = await this.rawRecordModel.create({
      ...dto,
      payload_hash,
    });

    this.logger.debug(
      `[RawRecord] created source=${dto.source} query="${dto.query}" hash=${payload_hash.slice(0, 8)}...`,
    );

    return { record, created: true };
  }

  /**
   * Find raw records by source and date range (for normalization jobs).
   */
  async findBySourceAndDate(
    source: DataSource,
    from: Date,
    to: Date,
  ): Promise<RawRecordDocument[]> {
    return this.rawRecordModel
      .find({
        source,
        collected_at: { $gte: from, $lte: to },
      })
      .sort({ collected_at: -1 })
      .exec();
  }

  async findById(id: string): Promise<RawRecordDocument | null> {
    return this.rawRecordModel.findById(id).exec();
  }

  async count(filter: Record<string, unknown> = {}): Promise<number> {
    return this.rawRecordModel.countDocuments(filter).exec();
  }
}
