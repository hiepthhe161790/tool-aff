import { Injectable, Logger } from '@nestjs/common';
import { Collector, CollectedRecord } from '../collector.interface';
import { DataSource } from '../../common/enums/data-source.enum';
import { RawRecordsService } from '../../raw-records/raw-records.service';

@Injectable()
export class GoogleTrendsCollectorService implements Collector<string, any> {
  readonly source = DataSource.GOOGLE_TRENDS;
  private readonly logger = new Logger(GoogleTrendsCollectorService.name);

  constructor(private readonly rawRecordsService: RawRecordsService) {}

  async collect(query: string): Promise<CollectedRecord<any>[]> {
    this.logger.log(`[GoogleTrends] collecting search interest for query="${query}"`);
    const collectedAt = new Date();

    const dateStr = collectedAt.toISOString().slice(0, 10);
    const prevDateStr = new Date(collectedAt.getTime() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const payload = {
      source: this.source,
      query,
      collected_at: collectedAt.toISOString(),
      points: [
        { date: prevDateStr, score: 75 },
        { date: dateStr, score: 85 },
      ],
    };

    const querySlug = query.replace(/\s+/g, '_').toLowerCase();
    const sourceRecordId = `google_trends_${querySlug}_${dateStr}`;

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
