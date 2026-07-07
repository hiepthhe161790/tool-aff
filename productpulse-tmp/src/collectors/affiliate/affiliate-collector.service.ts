import { Injectable, Logger } from '@nestjs/common';
import { Collector, CollectedRecord } from '../collector.interface';
import { DataSource } from '../../common/enums/data-source.enum';
import { RawRecordsService } from '../../raw-records/raw-records.service';

@Injectable()
export class AffiliateCollectorService implements Collector<string, any> {
  readonly source = DataSource.MANUAL;
  private readonly logger = new Logger(AffiliateCollectorService.name);

  constructor(private readonly rawRecordsService: RawRecordsService) {}

  async collect(query: string): Promise<CollectedRecord<any>[]> {
    this.logger.log(`[Affiliate] collecting commission rates for query="${query}"`);
    const collectedAt = new Date();

    const payload = {
      source: this.source,
      query,
      collected_at: collectedAt.toISOString(),
      commissions: [
        // Map mock platform product IDs to commission rates (e.g. 1001 -> 12%)
        { platform_product_id: '1001', commission_rate: 0.12 },
        { platform_product_id: '1002', commission_rate: 0.08 },
        { platform_product_id: '1003', commission_rate: 0.15 },
        // Fallback or generic matching by query slug
        { platform_product_id: `shopee_${query.replace(/\s+/g, '_').toLowerCase()}`, commission_rate: 0.10 },
      ],
    };

    const dateStr = collectedAt.toISOString().slice(0, 10);
    const querySlug = query.replace(/\s+/g, '_').toLowerCase();
    const sourceRecordId = `affiliate_${querySlug}_${dateStr}`;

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
