import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { HttpModule } from '@nestjs/axios';
import { ShopeeHttpAdapter } from './shopee/shopee-http.adapter';
import { ShopeeAffiliateAdapter } from './shopee/shopee-affiliate.adapter';
import { ShopeeCollectorService } from './shopee/shopee-collector.service';
import { WatchlistService } from './watchlist/watchlist.service';
import { CollectJobProcessor } from './jobs/collect-job.processor';
import { JobsController } from './jobs/jobs.controller';
import { WatchlistController } from './watchlist/watchlist.controller';
import { TiktokCollectorService } from './tiktok/tiktok-collector.service';
import { MetaAdsCollectorService } from './meta-ads/meta-ads-collector.service';
import { GoogleTrendsCollectorService } from './google-trends/google-trends-collector.service';
import { AffiliateCollectorService } from './affiliate/affiliate-collector.service';
import { RawRecordsModule } from '../raw-records/raw-records.module';
import { QUEUE_NAMES } from '../queue/queue.module';

@Module({
  imports: [
    HttpModule,
    RawRecordsModule,
    BullModule.registerQueue({ name: QUEUE_NAMES.COLLECT }),
  ],
  providers: [
    ShopeeHttpAdapter,
    ShopeeAffiliateAdapter,
    ShopeeCollectorService,
    TiktokCollectorService,
    MetaAdsCollectorService,
    GoogleTrendsCollectorService,
    AffiliateCollectorService,
    WatchlistService,
    CollectJobProcessor,
  ],
  controllers: [JobsController, WatchlistController],
  exports: [
    ShopeeCollectorService,
    TiktokCollectorService,
    MetaAdsCollectorService,
    GoogleTrendsCollectorService,
    AffiliateCollectorService,
    WatchlistService,
  ],
})
export class CollectorsModule {}

