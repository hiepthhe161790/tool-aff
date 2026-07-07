import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { KeywordsModule } from '../keywords/keywords.module';
import { ProductsModule } from '../products/products.module';
import { RankSnapshotsModule } from '../rank-snapshots/rank-snapshots.module';
import { AIModule } from '../ai/ai.module';
import { RankTrendController } from './rank-trend.controller';
import { RankTrendService } from './rank-trend.service';
import { KeywordDailyStats, KeywordDailyStatsSchema } from './schemas/keyword-daily-stats.schema';
import { RankBasedOpportunity, RankBasedOpportunitySchema } from './schemas/rank-based-opportunity.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: KeywordDailyStats.name, schema: KeywordDailyStatsSchema },
      { name: RankBasedOpportunity.name, schema: RankBasedOpportunitySchema },
    ]),
    KeywordsModule,
    ProductsModule,
    RankSnapshotsModule,
    AIModule,
  ],
  controllers: [RankTrendController],
  providers: [RankTrendService],
  exports: [RankTrendService],
})
export class RankTrendsModule {}
