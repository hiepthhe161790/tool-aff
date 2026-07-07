import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { NormalizerService } from './normalizer.service';
import { NormalizeJobProcessor } from './jobs/normalize-job.processor';
import { NormalizerJobsController } from './normalizer-jobs.controller';
import { RawRecordsModule } from '../raw-records/raw-records.module';
import { ProductsModule } from '../products/products.module';
import { SnapshotsModule } from '../snapshots/snapshots.module';
import { AdSignalsModule } from '../ad-signals/ad-signals.module';
import { TrendSignalsModule } from '../trend-signals/trend-signals.module';
import { QUEUE_NAMES } from '../queue/queue.module';

@Module({
  imports: [
    RawRecordsModule,
    ProductsModule,
    SnapshotsModule,
    AdSignalsModule,
    TrendSignalsModule,
    BullModule.registerQueue({ name: QUEUE_NAMES.NORMALIZE }),
  ],
  providers: [NormalizerService, NormalizeJobProcessor],
  controllers: [NormalizerJobsController],
  exports: [NormalizerService],
})
export class NormalizerModule {}
