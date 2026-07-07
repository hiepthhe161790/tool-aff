import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { DataSource } from '../../common/enums/data-source.enum';

export type RawRecordDocument = RawRecord & Document;

@Schema({
  collection: 'raw_records',
  timestamps: true,
  versionKey: false,
})
export class RawRecord {
  @Prop({
    type: String,
    enum: DataSource,
    required: true,
  })
  source: DataSource;

  @Prop({ type: String, required: true })
  source_record_id: string;

  @Prop({ type: String, required: true })
  query: string;

  @Prop({ type: String })
  category?: string;

  @Prop({ type: Date, required: true })
  collected_at: Date;

  /**
   * Raw platform payload — stored as-is for future re-normalization.
   * Type: Mixed allows any structure.
   */
  @Prop({ type: Types.ObjectId })
  payload: Record<string, unknown>;

  @Prop({ type: String, required: true })
  payload_hash: string;
}

export const RawRecordSchema = SchemaFactory.createForClass(RawRecord);

// ─── Indexes ─────────────────────────────────────────────────────────────────
// Compound index for deduplication: same source + record + date window
RawRecordSchema.index(
  { source: 1, source_record_id: 1, collected_at: -1 },
  { name: 'idx_source_record_date' },
);

// For date-range queries and TTL management
RawRecordSchema.index({ collected_at: -1 }, { name: 'idx_collected_at' });

// For deduplication by payload hash
RawRecordSchema.index({ payload_hash: 1 }, { name: 'idx_payload_hash' });
