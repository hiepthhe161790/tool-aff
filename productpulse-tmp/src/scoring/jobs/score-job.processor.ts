import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_NAMES } from '../../queue/queue.module';
import { ScoringService, ScoringResult } from '../scoring.service';
import { DataSource } from '../../common/enums/data-source.enum';

export interface ScoreJobData {
  source: DataSource;
  date: string; // YYYY-MM-DD
}

@Processor(QUEUE_NAMES.SCORE)
export class ScoreJobProcessor extends WorkerHost {
  private readonly logger = new Logger(ScoreJobProcessor.name);

  constructor(private readonly scoringService: ScoringService) {
    super();
  }

  async process(job: Job<ScoreJobData, ScoringResult>): Promise<ScoringResult> {
    const { source, date } = job.data;

    this.logger.log(`[ScoreJob] starting source=${source} date=${date} jobId=${job.id}`);

    await job.updateProgress(10);

    const result = await this.scoringService.generateOpportunities(source, date);

    await job.updateProgress(100);

    this.logger.log(
      `[ScoreJob] completed source=${source} date=${date} evaluated=${result.snapshots_evaluated} opportunities=${result.opportunities_created}`,
    );

    return result;
  }
}
