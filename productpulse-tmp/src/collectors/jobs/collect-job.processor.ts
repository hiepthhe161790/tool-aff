import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_NAMES } from '../../queue/queue.module';
import { ShopeeCollectorService } from '../shopee/shopee-collector.service';
import { WatchlistService } from '../watchlist/watchlist.service';

export interface CollectJobData {
  source: 'shopee';
  date: string; // YYYY-MM-DD — which day this run is for
  keywords?: string[]; // optional override; uses watchlist if not provided
}

export interface CollectJobResult {
  source: string;
  date: string;
  total_keywords: number;
  succeeded_keywords: number;
  failed_keywords: number;
  raw_records_created: number;
  raw_records_skipped: number;
  errors: Array<{ keyword: string; error: string }>;
}

/**
 * BullMQ Worker for the 'collect' queue.
 *
 * Isolation: each keyword is processed independently.
 * One keyword failing does NOT stop the remaining keywords.
 * All errors are collected and returned in the job result.
 */
@Processor(QUEUE_NAMES.COLLECT)
export class CollectJobProcessor extends WorkerHost {
  private readonly logger = new Logger(CollectJobProcessor.name);

  constructor(
    private readonly shopeeCollector: ShopeeCollectorService,
    private readonly watchlistService: WatchlistService,
  ) {
    super();
  }

  async process(job: Job<CollectJobData, CollectJobResult>): Promise<CollectJobResult> {
    const { source, date } = job.data;

    this.logger.log(`[CollectJob] starting source=${source} date=${date} jobId=${job.id}`);

    if (source !== 'shopee') {
      throw new Error(`Unsupported source: ${source}. Only 'shopee' is implemented in Phase 2.`);
    }

    const watchlist = this.watchlistService.getEnabledKeywords(job.data.keywords);

    const result: CollectJobResult = {
      source,
      date,
      total_keywords: watchlist.length,
      succeeded_keywords: 0,
      failed_keywords: 0,
      raw_records_created: 0,
      raw_records_skipped: 0,
      errors: [],
    };

    for (const queryConfig of watchlist) {
      try {
        await job.updateProgress(
          Math.round((result.succeeded_keywords / watchlist.length) * 100),
        );

        const records = await this.shopeeCollector.collect(queryConfig);

        // Each collect() returns 1 record (one per query)
        result.raw_records_created += records.length;
        result.succeeded_keywords += 1;

        this.logger.log(
          `[CollectJob] keyword="${queryConfig.keyword}" records=${records.length}`,
        );
      } catch (err) {
        // Failure isolation: log, record error, continue to next keyword
        const errorMessage = err instanceof Error ? err.message : String(err);
        result.failed_keywords += 1;
        result.errors.push({ keyword: queryConfig.keyword, error: errorMessage });

        this.logger.error(
          `[CollectJob] keyword="${queryConfig.keyword}" FAILED: ${errorMessage}`,
        );
      }
    }

    await job.updateProgress(100);

    this.logger.log(
      `[CollectJob] done date=${date} succeeded=${result.succeeded_keywords} failed=${result.failed_keywords} created=${result.raw_records_created}`,
    );

    return result;
  }
}
