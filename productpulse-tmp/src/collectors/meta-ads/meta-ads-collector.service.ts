import { Injectable, Logger } from '@nestjs/common';
import { Collector, CollectedRecord } from '../collector.interface';
import { DataSource } from '../../common/enums/data-source.enum';
import { RawRecordsService } from '../../raw-records/raw-records.service';

@Injectable()
export class MetaAdsCollectorService implements Collector<string, any> {
  readonly source = DataSource.META_ADS;
  private readonly logger = new Logger(MetaAdsCollectorService.name);

  constructor(private readonly rawRecordsService: RawRecordsService) {}

  async collect(query: string): Promise<CollectedRecord<any>[]> {
    this.logger.log(`[MetaAds] collecting ad signals for query="${query}"`);
    const collectedAt = new Date();

    const payload = {
      source: this.source,
      query,
      collected_at: collectedAt.toISOString(),
      ads: [
        {
          ad_id: `meta_ad_${query.replace(/\s+/g, '_')}_1`,
          advertiser_name: 'Gia Dụng Pro',
          creative_text: `Giải pháp ${query} hàng đầu Việt Nam. Ship COD toàn quốc.`,
          first_seen_at: new Date(collectedAt.getTime() - 25 * 24 * 60 * 60 * 1000).toISOString(),
          last_seen_at: collectedAt.toISOString(),
          active_days: 25,
          is_active: true,
          landing_url: 'https://example.com/meta-landing-page',
        },
      ],
    };

    const dateStr = collectedAt.toISOString().slice(0, 10);
    const querySlug = query.replace(/\s+/g, '_').toLowerCase();
    const sourceRecordId = `meta_ads_${querySlug}_${dateStr}`;

    const { record } = await this.rawRecordsService.upsertByHash({
      source: this.source,
      source_record_id: sourceRecordId,
      query,
      collected_at: collectedAt,
      payload,
    });

    return [
      {
        source: this.source,
        sourceRecordId: (record as any)._id?.toString() ?? sourceRecordId,
        query,
        collectedAt,
        payload,
        payloadHash: RawRecordsService.computePayloadHash(payload),
      },
    ];
  }
}
