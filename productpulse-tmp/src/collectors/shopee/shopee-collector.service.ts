import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Collector,
  CollectedRecord,
} from '../collector.interface';
import { DataSource } from '../../common/enums/data-source.enum';
import { ShopeeHttpAdapter } from './shopee-http.adapter';
import { ShopeeAffiliateAdapter } from './shopee-affiliate.adapter';
import { RawRecordsService } from '../../raw-records/raw-records.service';
import {
  ShopeeQueryConfig,
  ShopeeRawSearchPayload,
} from './shopee.types';

/**
 * Shopee collector — implements the Collector interface.
 *
 * Strategy pattern:
 * - If SHOPEE_AFFILIATE_API_KEY is set → uses ShopeeAffiliateAdapter (official, recommended)
 * - Otherwise → logs a warning and skips. Does NOT use browser cookies or anti-bot bypass.
 *
 * To add data without Shopee API, use the Manual Import module:
 *   POST /imports/fixture/shopee
 *   POST /imports/shopee-json
 *   POST /imports/shopee-csv
 */
@Injectable()
export class ShopeeCollectorService
  implements Collector<ShopeeQueryConfig, ShopeeRawSearchPayload>
{
  readonly source = DataSource.SHOPEE;
  private readonly logger = new Logger(ShopeeCollectorService.name);
  private readonly useAffiliate: boolean;

  constructor(
    private readonly httpAdapter: ShopeeHttpAdapter,
    private readonly affiliateAdapter: ShopeeAffiliateAdapter,
    private readonly rawRecordsService: RawRecordsService,
    private readonly configService: ConfigService,
  ) {
    this.useAffiliate = this.affiliateAdapter.isConfigured;
    if (this.useAffiliate) {
      this.logger.log('[Shopee] Affiliate API configured — using official adapter');
    } else {
      this.logger.log(
        '[Shopee] No SHOPEE_AFFILIATE_API_KEY found. ' +
        'Shopee collection will run in public HTTP fallback mode.',
      );
    }
  }

  /**
   * Collect products for a single keyword/category query.
   *
   * If Affiliate API is configured → uses it.
   * If not → skips gracefully (no error, no 403 spam).
   */
  async collect(
    query: ShopeeQueryConfig,
  ): Promise<CollectedRecord<ShopeeRawSearchPayload>[]> {
    this.logger.log(
      `[Shopee] collecting keyword="${query.keyword}" category="${query.category}" limit=${query.limit_per_keyword}`,
    );

    // Strategy: Affiliate API (if available)
    if (this.useAffiliate) {
      const records = await this.affiliateAdapter.collect(
        query.keyword,
        query.category,
      );
      return records as unknown as CollectedRecord<ShopeeRawSearchPayload>[];
    }

    // Strategy 2: Public HTTP API (fallback)
    this.logger.log(
      `[Shopee] Affiliate API not configured. Falling back to public HTTP Adapter for keyword="${query.keyword}"...`,
    );
    try {
      const items = await this.httpAdapter.searchByKeyword(
        query.keyword,
        query.limit_per_keyword,
      );

      if (items.length === 0) {
        this.logger.warn(`[Shopee] Public HTTP search returned 0 items`);
        return [];
      }

      const payload: ShopeeRawSearchPayload = {
        source: 'shopee_public',
        query: query.keyword,
        category: query.category,
        collected_at: new Date().toISOString(),
        items,
      };

      const hash = RawRecordsService.computePayloadHash(payload as any);
      const sourceRecordId = this.buildSourceRecordId(query, new Date());

      const { record } = await this.rawRecordsService.upsertByHash({
        source: this.source,
        source_record_id: sourceRecordId,
        query: query.keyword,
        category: query.category,
        collected_at: new Date(),
        payload: payload as any,
      });

      return [
        {
          source: this.source,
          sourceRecordId: record._id?.toString() ?? sourceRecordId,
          query: query.keyword,
          category: query.category,
          collectedAt: new Date(),
          payload,
          payloadHash: hash,
        },
      ];
    } catch (err) {
      this.logger.error(
        `[Shopee] failed to collect public keyword="${query.keyword}": ${err.message}`,
      );
      return [];
    }
  }

  /**
   * Build a deterministic source_record_id from keyword + date.
   * Format: shopee_{keyword_slug}_{YYYY-MM-DD}
   */
  private buildSourceRecordId(query: ShopeeQueryConfig, date: Date): string {
    const dateStr = date.toISOString().slice(0, 10);
    const keywordSlug = query.keyword.replace(/\s+/g, '_').toLowerCase();
    return `shopee_${keywordSlug}_${dateStr}`;
  }
}
