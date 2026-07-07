import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { QUEUE_NAMES } from '../../queue/queue.module';
import { EnqueueShopeeCollectDto } from './dto/enqueue-shopee-collect.dto';

@Controller('jobs')
export class JobsController {
  constructor(
    @InjectQueue(QUEUE_NAMES.COLLECT)
    private readonly collectQueue: Queue,
  ) {}

  /**
   * POST /jobs/collect/shopee
   * Enqueue a Shopee collection job. Returns job_id immediately.
   * Follows API contract in docs/07-api-contract.md.
   */
  @Post('collect/shopee')
  async enqueueShopeeCollect(@Body() dto: EnqueueShopeeCollectDto) {
    const date = dto.date ?? new Date().toISOString().slice(0, 10);

    const job = await this.collectQueue.add(
      'collect:shopee',
      {
        source: 'shopee',
        date,
        keywords: dto.keywords,
      },
      {
        jobId: `collect_shopee_${date}_${Date.now()}`,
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

  /**
   * GET /jobs/:id
   * Returns job state from BullMQ.
   * Follows API contract in docs/07-api-contract.md.
   */
  @Get(':id')
  async getJob(@Param('id') id: string) {
    const job = await this.collectQueue.getJob(id);

    if (!job) {
      return {
        ok: false,
        error: { code: 'JOB_NOT_FOUND', message: `Job ${id} not found` },
        meta: { timestamp: new Date().toISOString() },
      };
    }

    const state = await job.getState();
    const progress = job.progress;

    return {
      ok: true,
      data: {
        job_id: job.id,
        name: job.name,
        status: state,
        progress,
        created_at: new Date(job.timestamp).toISOString(),
        finished_at: job.finishedOn
          ? new Date(job.finishedOn).toISOString()
          : null,
        result: job.returnvalue ?? null,
        failed_reason: job.failedReason ?? null,
      },
      meta: { timestamp: new Date().toISOString() },
    };
  }
}
