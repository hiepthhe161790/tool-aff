import { Module } from '@nestjs/common';
import { TelegramService } from './telegram.service';
import { TelegramAlertsController } from './telegram-alerts.controller';
import { OpportunitiesModule } from '../../opportunities/opportunities.module';
import { RankTrendsModule } from '../../rank-trends/rank-trends.module';

@Module({
  imports: [OpportunitiesModule, RankTrendsModule],
  providers: [TelegramService],
  controllers: [TelegramAlertsController],
  exports: [TelegramService],
})
export class TelegramModule {}
