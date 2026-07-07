import { Body, Controller, Post } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { QUEUE_NAMES } from '../queue/queue.module';
import { EnqueueNormalizeDto } from './dto/enqueue-normalize.dto';

@Controller('jobs')
export class NormalizerJobsController {
  constructor(
    @InjectQueue(QUEUE_NAMES.NORMALIZE)
    private readonly normalizeQueue: Queue,
  ) {}

  /**
   * POST /jobs/normalize
   * Enqueues a job to normalize raw records for a specific source and date.
   */
  @Post('normalize')
  async enqueueNormalize(@Body() dto: EnqueueNormalizeDto) {
    const date = dto.date ?? new Date().toISOString().slice(0, 10);

    const job = await this.normalizeQueue.add(
      'normalize',
      {
        source: dto.source,
        date,
      },
      {
        jobId: `normalize_${dto.source}_${date}_${Date.now()}`,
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
