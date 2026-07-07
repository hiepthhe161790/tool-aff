import { Injectable, Logger } from '@nestjs/common';
import { Collector, CollectedRecord } from '../collector.interface';
import { DataSource } from '../../common/enums/data-source.enum';
import { RawRecordsService } from '../../raw-records/raw-records.service';

@Injectable()
export class TiktokCollectorService implements Collector<string, any> {
  readonly source = DataSource.TIKTOK;
  private readonly logger = new Logger(TiktokCollectorService.name);

  constructor(private readonly rawRecordsService: RawRecordsService) {}

  async collect(query: string): Promise<CollectedRecord<any>[]> {
    this.logger.log(`[TikTok] collecting ad signals for query="${query}"`);
    const collectedAt = new Date();

    // Mock API payload generation for MVP
    const payload = {
      source: this.source,
      query,
      collected_at: collectedAt.toISOString(),
      ads: [
        {
          ad_id: `tiktok_ad_${query.replace(/\s+/g, '_')}_1`,
          advertiser_name: 'TikTok Affiliate Store',
          creative_text: `Mua ngay ${query} để nhận ưu đãi hot hôm nay!`,
          first_seen_at: new Date(collectedAt.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString(),
          last_seen_at: collectedAt.toISOString(),
          active_days: 15,
          is_active: true,
          views: 350000,
          likes: 18000,
        },
      ],
    };

    const dateStr = collectedAt.toISOString().slice(0, 10);
    const querySlug = query.replace(/\s+/g, '_').toLowerCase();
    const sourceRecordId = `tiktok_${querySlug}_${dateStr}`;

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
