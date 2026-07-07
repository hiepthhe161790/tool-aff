import { Module } from '@nestjs/common';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { RedisModule } from './redis/redis.module';
import { QueueModule } from './queue/queue.module';
import { HealthModule } from './health/health.module';
import { RawRecordsModule } from './raw-records/raw-records.module';
import { ProductsModule } from './products/products.module';
import { SnapshotsModule } from './snapshots/snapshots.module';
import { OpportunitiesModule } from './opportunities/opportunities.module';
import { CollectorsModule } from './collectors/collectors.module';
import { NormalizerModule } from './normalizer/normalizer.module';
import { ScoringModule } from './scoring/scoring.module';
import { TelegramModule } from './alerts/telegram/telegram.module';
import { AdSignalsModule } from './ad-signals/ad-signals.module';
import { TrendSignalsModule } from './trend-signals/trend-signals.module';
import { ImportsModule } from './imports/imports.module';
import { AIModule } from './ai/ai.module';
import { KeywordsModule } from './keywords/keywords.module';
import { RankSnapshotsModule } from './rank-snapshots/rank-snapshots.module';
import { RankTrendsModule } from './rank-trends/rank-trends.module';

@Module({
  imports: [
    // Config must be first — all other modules depend on it
    ConfigModule,
    // Infrastructure
    DatabaseModule,
    RedisModule,
    QueueModule,
    // Domain — Phase 1
    RawRecordsModule,
    ProductsModule,
    SnapshotsModule,
    KeywordsModule,
    RankSnapshotsModule,
    RankTrendsModule,
    OpportunitiesModule,
    // Features
    HealthModule,
    // Collectors — Phase 2
    CollectorsModule,
    // Normalizer — Phase 3
    NormalizerModule,
    // Scoring — Phase 4
    ScoringModule,
    // Alerts — Phase 5
    TelegramModule,
    // AI review — Phase 6
    AIModule,
    // Multi-source — Phase 7
    AdSignalsModule,
    TrendSignalsModule,
    // Manual Imports — Phase 8
    ImportsModule,
  ],
})
export class AppModule {}


