import { DataSource } from '../common/enums/data-source.enum';

/**
 * A single raw record returned by a collector.
 * Always store raw records before normalizing.
 */
export interface CollectedRecord<TRaw = unknown> {
  source: DataSource;
  sourceRecordId: string;
  query: string;
  category?: string;
  collectedAt: Date;
  payload: TRaw;
  payloadHash: string;
}

/**
 * Base interface for all platform collectors.
 * Implement this for each new data source (Shopee, TikTok, Meta, etc.)
 *
 * Rules:
 * - Must support rate limiting and retry with backoff.
 * - Must NOT bypass captcha or anti-bot systems.
 * - Must store source attribution.
 */
export interface Collector<TQuery = unknown, TRaw = unknown> {
  source: DataSource;
  collect(query: TQuery): Promise<CollectedRecord<TRaw>[]>;
}
