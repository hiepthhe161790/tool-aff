import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_NAMES } from '../../queue/queue.module';
import { NormalizerService, NormalizerResult } from '../normalizer.service';
import { DataSource } from '../../common/enums/data-source.enum';

export interface NormalizeJobData {
  source: DataSource;
  date: string; // YYYY-MM-DD
}

@Processor(QUEUE_NAMES.NORMALIZE)
export class NormalizeJobProcessor extends WorkerHost {
  private readonly logger = new Logger(NormalizeJobProcessor.name);

  constructor(private readonly normalizerService: NormalizerService) {
    super();
  }

  async process(job: Job<NormalizeJobData, NormalizerResult>): Promise<NormalizerResult> {
    const { source, date } = job.data;

    this.logger.log(`[NormalizeJob] starting source=${source} date=${date} jobId=${job.id}`);

    await job.updateProgress(10);

    const result = await this.normalizerService.normalize(source, date);

    await job.updateProgress(100);

    this.logger.log(
      `[NormalizeJob] completed source=${source} date=${date} records=${result.processed_raw_records} products=${result.products_processed} snapshots=${result.snapshots_processed}`,
    );

    return result;
  }
}
