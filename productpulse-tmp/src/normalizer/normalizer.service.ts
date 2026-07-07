import { Injectable, Logger } from '@nestjs/common';
import { RawRecordsService } from '../raw-records/raw-records.service';
import { ProductsService } from '../products/products.service';
import { SnapshotsService } from '../snapshots/snapshots.service';
import { DataSource } from '../common/enums/data-source.enum';
import { ShopeeRawSearchPayload } from '../collectors/shopee/shopee.types';
import { mapShopeeItemToProduct, mapShopeeItemToSnapshot } from './mappers/shopee.mapper';
import { AdSignalsService } from '../ad-signals/ad-signals.service';
import { TrendSignalsService } from '../trend-signals/trend-signals.service';

export interface NormalizerResult {
  source: DataSource;
  date: string;
  processed_raw_records: number;
  products_processed: number;
  snapshots_processed: number;
}

@Injectable()
export class NormalizerService {
  private readonly logger = new Logger(NormalizerService.name);

  constructor(
    private readonly rawRecordsService: RawRecordsService,
    private readonly productsService: ProductsService,
    private readonly snapshotsService: SnapshotsService,
    private readonly adSignalsService: AdSignalsService,
    private readonly trendSignalsService: TrendSignalsService,
  ) {}

  /**
   * Normalize all raw records for a specific source and date.
   * Day boundaries are defined in UTC.
   */
  async normalize(source: DataSource, date: string): Promise<NormalizerResult> {
    this.logger.log(`[Normalizer] starting normalization for source=${source} date=${date}`);

    const startOfDay = new Date(`${date}T00:00:00.000Z`);
    const endOfDay = new Date(`${date}T23:59:59.999Z`);

    const rawRecords = await this.rawRecordsService.findBySourceAndDate(
      source,
      startOfDay,
      endOfDay,
    );

    this.logger.log(`[Normalizer] found ${rawRecords.length} raw records to process for ${date}`);

    let productsProcessed = 0;
    let snapshotsProcessed = 0;

    for (const rawRecord of rawRecords) {
      try {
        if (source === DataSource.SHOPEE) {
          const payload = rawRecord.payload as unknown as ShopeeRawSearchPayload;
          if (!payload || !payload.items) continue;

          const category = rawRecord.category || 'general';

          for (const item of payload.items) {
            try {
              // 1. Map & Upsert Product
              const productDto = mapShopeeItemToProduct(item, category, rawRecord.collected_at);
              const { product } = await this.productsService.upsert(productDto);
              productsProcessed++;

              // 2. Map & Upsert Snapshot referencing the product's _id
              const snapshotDto = mapShopeeItemToSnapshot(
                item,
                product._id,
                date,
                rawRecord._id,
              );
              await this.snapshotsService.upsert(snapshotDto);
              snapshotsProcessed++;
            } catch (itemErr) {
              this.logger.error(`[Normalizer] failed to process Shopee item: ${itemErr.message}`);
            }
          }
        } else if (source === DataSource.TIKTOK) {
          const payload = rawRecord.payload as any;
          if (!payload || !payload.ads) continue;

          const products = await this.productsService.find({ q: rawRecord.query });
          for (const product of products) {
            for (const ad of payload.ads) {
              await this.adSignalsService.upsert({
                product_id: product._id,
                source: 'tiktok',
                advertiser_name: ad.advertiser_name || '',
                ad_id: ad.ad_id,
                creative_text: ad.creative_text || '',
                first_seen_at: new Date(ad.first_seen_at || rawRecord.collected_at),
                last_seen_at: new Date(ad.last_seen_at || rawRecord.collected_at),
                active_days: ad.active_days || 1,
                is_active: ad.is_active !== false,
                detected_product_name: product.canonical_name,
              });
            }
          }
          productsProcessed += products.length;
        } else if (source === DataSource.META_ADS) {
          const payload = rawRecord.payload as any;
          if (!payload || !payload.ads) continue;

          const products = await this.productsService.find({ q: rawRecord.query });
          for (const product of products) {
            for (const ad of payload.ads) {
              await this.adSignalsService.upsert({
                product_id: product._id,
                source: 'meta_ads',
                advertiser_name: ad.advertiser_name || '',
                ad_id: ad.ad_id,
                ad_url: ad.ad_url || '',
                creative_text: ad.creative_text || '',
                first_seen_at: new Date(ad.first_seen_at || rawRecord.collected_at),
                last_seen_at: new Date(ad.last_seen_at || rawRecord.collected_at),
                active_days: ad.active_days || 1,
                is_active: ad.is_active !== false,
                landing_url: ad.landing_url || '',
                detected_product_name: product.canonical_name,
              });
            }
          }
          productsProcessed += products.length;
        } else if (source === DataSource.GOOGLE_TRENDS) {
          const payload = rawRecord.payload as any;
          if (!payload || !payload.points) continue;

          const products = await this.productsService.find({ q: rawRecord.query });
          for (const product of products) {
            for (const point of payload.points) {
              await this.trendSignalsService.upsert({
                product_id: product._id,
                source: 'google_trends',
                date: point.date,
                search_volume_score: point.score,
                keyword: rawRecord.query,
              });
            }
          }
          productsProcessed += products.length;
        } else if (source === DataSource.MANUAL) {
          const payload = rawRecord.payload as any;
          if (!payload || !payload.commissions) continue;

          for (const commission of payload.commissions) {
            const product = await this.productsService.findByPlatformProductId(
              DataSource.SHOPEE,
              commission.platform_product_id,
            );
            if (product) {
              await this.snapshotsService.upsert({
                product_id: product._id,
                source: DataSource.SHOPEE,
                date,
                price: product.price,
                rating: product.rating,
                review_count: product.review_count,
                sold: product.sold,
                historical_sold: product.historical_sold,
                commission_rate: commission.commission_rate,
              });
              snapshotsProcessed++;
            }
          }
        }
      } catch (err) {
        this.logger.error(`[Normalizer] failed to process raw record ${rawRecord._id}: ${err.message}`);
      }
    }

    this.logger.log(
      `[Normalizer] completed for date=${date}: raw_records=${rawRecords.length} products=${productsProcessed} snapshots=${snapshotsProcessed}`,
    );

    return {
      source,
      date,
      processed_raw_records: rawRecords.length,
      products_processed: productsProcessed,
      snapshots_processed: snapshotsProcessed,
    };
  }
}
