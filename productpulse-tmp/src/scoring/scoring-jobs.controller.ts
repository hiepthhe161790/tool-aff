import { Body, Controller, Post } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { QUEUE_NAMES } from '../queue/queue.module';
import { EnqueueScoreDto } from './dto/enqueue-score.dto';

@Controller('jobs')
export class ScoringJobsController {
  constructor(
    @InjectQueue(QUEUE_NAMES.SCORE)
    private readonly scoreQueue: Queue,
  ) {}

  /**
   * POST /jobs/score
   * Enqueues a job to run the scoring engine for a specific source and date.
   */
  @Post('score')
  async enqueueScore(@Body() dto: EnqueueScoreDto) {
    const date = dto.date ?? new Date().toISOString().slice(0, 10);

    const job = await this.scoreQueue.add(
      'score',
      {
        source: dto.source,
        date,
      },
      {
        jobId: `score_${dto.source}_${date}_${Date.now()}`,
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
      },
    );

    return {
      ok: true,
      data: {
        job_id: job.id,
        status: 'queued',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    };
  }
}
