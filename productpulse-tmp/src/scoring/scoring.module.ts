import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ScoringService } from './scoring.service';
import { ScoreJobProcessor } from './jobs/score-job.processor';
import { ScoringJobsController } from './scoring-jobs.controller';
import { SnapshotsModule } from '../snapshots/snapshots.module';
import { ProductsModule } from '../products/products.module';
import { OpportunitiesModule } from '../opportunities/opportunities.module';
import { AIModule } from '../ai/ai.module';
import { AdSignalsModule } from '../ad-signals/ad-signals.module';
import { TrendSignalsModule } from '../trend-signals/trend-signals.module';
import { QUEUE_NAMES } from '../queue/queue.module';

@Module({
  imports: [
    SnapshotsModule,
    ProductsModule,
    OpportunitiesModule,
    AIModule,
    AdSignalsModule,
    TrendSignalsModule,
    BullModule.registerQueue({ name: QUEUE_NAMES.SCORE }),
  ],
  providers: [ScoringService, ScoreJobProcessor],
  controllers: [ScoringJobsController],
  exports: [ScoringService],
})
export class ScoringModule {}
