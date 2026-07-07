import { Injectable, Logger } from '@nestjs/common';
import { SnapshotsService } from '../snapshots/snapshots.service';
import { ProductsService } from '../products/products.service';
import { OpportunitiesService } from '../opportunities/opportunities.service';
import { DataSource } from '../common/enums/data-source.enum';
import { scoreOpportunity, ScoreInput, normalizeLargeNumber } from './scoring.helper';
import { Types } from 'mongoose';
import { AIService } from '../ai/ai.service';
import { AdSignalsService } from '../ad-signals/ad-signals.service';
import { TrendSignalsService } from '../trend-signals/trend-signals.service';

export interface ScoringResult {
  source: DataSource;
  date: string;
  snapshots_evaluated: number;
  opportunities_created: number;
}

@Injectable()
export class ScoringService {
  private readonly logger = new Logger(ScoringService.name);

  constructor(
    private readonly snapshotsService: SnapshotsService,
    private readonly productsService: ProductsService,
    private readonly opportunitiesService: OpportunitiesService,
    private readonly aiService: AIService,
    private readonly adSignalsService: AdSignalsService,
    private readonly trendSignalsService: TrendSignalsService,
  ) {}

  /**
   * Run the scoring engine for all products on a specific date.
   * Day boundaries are defined in UTC.
   */
  async generateOpportunities(
    source: DataSource,
    date: string,
  ): Promise<ScoringResult> {
    this.logger.log(`[ScoringEngine] starting generation for source=${source} date=${date}`);

    if (source !== DataSource.SHOPEE) {
      throw new Error(`Unsupported source: ${source}. Only Shopee is implemented in Phase 4.`);
    }

    const currentDate = new Date(`${date}T00:00:00.000Z`);
    const sevenDaysAgoDate = new Date(currentDate.getTime() - 7 * 24 * 60 * 60 * 1000);
    const sevenDaysAgoStr = sevenDaysAgoDate.toISOString().slice(0, 10);

    // 1. Get all snapshots for this date
    const snapshots = await this.snapshotsService.findByDate(date, source);
    this.logger.log(
      `[ScoringEngine] evaluating ${snapshots.length} product snapshots for ${date}`,
    );

    let opportunitiesCreated = 0;

    for (const snapshot of snapshots) {
      try {
        // 2. Fetch product details
        const product = await this.productsService.findById(snapshot.product_id);
        if (!product) {
          this.logger.warn(
            `[ScoringEngine] product details not found for product_id=${snapshot.product_id}. Skipping.`,
          );
          continue;
        }

        // 3. Find 7-day-ago baseline snapshot
        let sold7DaysAgo = snapshot.sold;
        let review7DaysAgo = snapshot.review_count;

        const oldSnapshot = await this.snapshotsService.findByProductAndDate(
          snapshot.product_id,
          sevenDaysAgoStr,
        );

        if (oldSnapshot) {
          sold7DaysAgo = oldSnapshot.sold;
          review7DaysAgo = oldSnapshot.review_count;
        } else {
          // Fallback: search for snapshots of this product before today, sorted by date asc (oldest)
          const rangeSnapshots = await this.snapshotsService.findByProductAndDateRange(
            snapshot.product_id,
            sevenDaysAgoStr,
            date,
          );
          const beforeToday = rangeSnapshots.filter((s) => s.date !== date);
          if (beforeToday.length > 0) {
            sold7DaysAgo = beforeToday[0].sold;
            review7DaysAgo = beforeToday[0].review_count;
          }
        }

        // 4. Calculate first seen days ago
        const firstSeenAt = product.first_seen_at || (product as any).createdAt || currentDate;
        const firstSeenDaysAgo = Math.max(
          Math.round((currentDate.getTime() - firstSeenAt.getTime()) / (24 * 60 * 60 * 1000)),
          0,
        );

        // 5. Construct ScoreInput
        let contentScore = 0.85; // Default fallback
        try {
          const aiReview = await this.aiService.getOrCreateReview(product, snapshot, date);
          if (aiReview) {
            contentScore = (aiReview.pain_point_score + aiReview.viral_score + aiReview.content_angle_score) / 30;
          }
        } catch (err) {
          this.logger.warn(`Failed to fetch or generate AI review for product=${product._id}: ${err.message}`);
        }

        // Fetch multi-source metrics
        const adSignals = await this.adSignalsService.findByProduct(product._id);
        const tiktokAds = adSignals.filter((a) => a.source === 'tiktok');

        let tiktokTrendScore: number | undefined = undefined;
        if (tiktokAds.length > 0) {
          tiktokTrendScore = Math.min(1.0, tiktokAds.length / 5);
        }

        let adSignalScore: number | undefined = undefined;
        if (adSignals.length > 0) {
          const activeAds = adSignals.filter((a) => a.is_active);
          const numberOfActiveAds = activeAds.length;
          const activeAdDays = activeAds.length > 0 ? Math.max(...activeAds.map((a) => a.active_days || 1)) : 0;
          adSignalScore = Math.min(
            Math.max(
              0.6 * normalizeLargeNumber(activeAdDays, 7, 60) +
                0.4 * normalizeLargeNumber(numberOfActiveAds, 1, 20),
              0,
            ),
            1.0,
          );
        }

        let affiliateScore: number | undefined = undefined;
        if (snapshot.commission_rate !== undefined && snapshot.commission_rate !== 0.05) {
          affiliateScore = Math.min(snapshot.commission_rate / 0.20, 1.0);
        }

        let googleTrendScore: number | undefined = undefined;
        const latestTrend = await this.trendSignalsService.findLatestByProduct(product._id);
        if (latestTrend) {
          googleTrendScore = latestTrend.search_volume_score / 100;
        }

        let riskScore: number | undefined = undefined;
        if (snapshot.rating > 0 && snapshot.rating < 3.8) {
          riskScore = 0.8;
        }

        const input: ScoreInput = {
          name: product.canonical_name,
          price: snapshot.price,
          rating: snapshot.rating,
          soldToday: snapshot.sold,
          sold7DaysAgo,
          reviewToday: snapshot.review_count,
          review7DaysAgo,
          historicalSold: snapshot.historical_sold,
          numberOfSimilarProducts: 0, // Shopee MVP default
          contentScore,
          firstSeenDaysAgo,
          tiktokTrendScore,
          adSignalScore,
          affiliateScore,
          googleTrendScore,
          riskScore,
        };

        // 6. Run pure scoring algorithm
        const scoreResult = scoreOpportunity(input);

        // 7. Map to Opportunity DTO and upsert
        await this.opportunitiesService.upsert({
          product_id: snapshot.product_id,
          date,
          score: scoreResult.score,
          trend_score: parseFloat((scoreResult.metrics.velocityScore * 10).toFixed(2)),
          demand_score: parseFloat((scoreResult.metrics.soldGrowth7d * 10).toFixed(2)),
          competition_score: parseFloat(((1 - scoreResult.metrics.saturationPenalty) * 10).toFixed(2)),
          content_score: parseFloat((scoreResult.metrics.contentScore * 10).toFixed(2)),
          affiliate_score: parseFloat(((scoreResult.metrics.affiliateScore ?? 0.5) * 10).toFixed(2)),
          risk_score: parseFloat(((scoreResult.metrics.riskScore ?? 0) * 10).toFixed(2)),
          metrics: {
            sold_growth_7d: scoreResult.metrics.soldGrowth7d,
            review_growth_7d: scoreResult.metrics.reviewGrowth7d,
            velocity_score: scoreResult.metrics.velocityScore,
            quality_score: scoreResult.metrics.qualityScore,
            price_fit_score: scoreResult.metrics.priceFitScore,
            saturation_penalty: scoreResult.metrics.saturationPenalty,
            content_score: scoreResult.metrics.contentScore,
            freshness_score: scoreResult.metrics.freshnessScore,
            tiktok_trend_score: scoreResult.metrics.tiktokTrendScore,
            ad_signal_score: scoreResult.metrics.adSignalScore,
            affiliate_score: scoreResult.metrics.affiliateScore,
            google_trend_score: scoreResult.metrics.googleTrendScore,
            risk_score: scoreResult.metrics.riskScore,
            rating: snapshot.rating,
            review_count: snapshot.review_count,
            sold: snapshot.sold,
          },
          labels: scoreResult.labels,
          reasons: scoreResult.reasons,
        });

        opportunitiesCreated++;
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err);
        this.logger.error(
          `[ScoringEngine] failed to generate opportunity for product_id=${snapshot.product_id}: ${errMsg}`,
        );
      }
    }

    this.logger.log(
      `[ScoringEngine] generation completed for source=${source} date=${date}: snapshots_evaluated=${snapshots.length} opportunities_created=${opportunitiesCreated}`,
    );

    return {
      source,
      date,
      snapshots_evaluated: snapshots.length,
      opportunities_created: opportunitiesCreated,
    };
  }
}
