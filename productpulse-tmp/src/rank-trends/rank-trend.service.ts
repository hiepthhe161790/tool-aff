import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { KeywordsService } from '../keywords/keywords.service';
import { ProductsService } from '../products/products.service';
import { RankSnapshotsService } from '../rank-snapshots/rank-snapshots.service';
import { AIService } from '../ai/ai.service';
import { KeywordDailyStats, KeywordDailyStatsDocument } from './schemas/keyword-daily-stats.schema';
import { RankBasedOpportunity, RankBasedOpportunityDocument } from './schemas/rank-based-opportunity.schema';
import {
  calculateOpportunityScore,
  calculateRankMomentumScore,
  getPriceFitScore,
  normalizeRating,
  getFreshnessScore,
} from './rank-trend.helper';
import { ProductLabel } from '../common/enums/product-label.enum';

@Injectable()
export class RankTrendService {
  private readonly logger = new Logger(RankTrendService.name);

  constructor(
    private readonly keywordsService: KeywordsService,
    private readonly productsService: ProductsService,
    private readonly rankSnapshotsService: RankSnapshotsService,
    private readonly aiService: AIService,
    @InjectModel(KeywordDailyStats.name)
    private readonly keywordDailyStatsModel: Model<KeywordDailyStatsDocument>,
    @InjectModel(RankBasedOpportunity.name)
    private readonly rankBasedOpportunityModel: Model<RankBasedOpportunityDocument>,
  ) {}

  /**
   * Run the Rank-Based Trend calculations for all keywords and products for a given date.
   */
  async calculateTrends(date: string): Promise<{
    keywords_processed: number;
    opportunities_created: number;
  }> {
    this.logger.log(`[RankTrendEngine] starting calculation for date=${date}`);

    const snapshotsToday = await this.rankSnapshotsService.find({ date });
    if (snapshotsToday.length === 0) {
      this.logger.warn(`No rank snapshots found for date=${date}`);
      return { keywords_processed: 0, opportunities_created: 0 };
    }

    const sevenDaysAgoDate = new Date(new Date(date).getTime() - 7 * 24 * 60 * 60 * 1000);
    const sevenDaysAgoStr = sevenDaysAgoDate.toISOString().slice(0, 10);

    // Group current snapshots by keyword
    const snapshotsByKeyword: Record<string, typeof snapshotsToday> = {};
    for (const snap of snapshotsToday) {
      const kwIdStr = snap.keyword_id.toString();
      if (!snapshotsByKeyword[kwIdStr]) {
        snapshotsByKeyword[kwIdStr] = [];
      }
      snapshotsByKeyword[kwIdStr].push(snap);
    }

    const keywordIds = Object.keys(snapshotsByKeyword);
    let opportunitiesCreated = 0;

    // Track product aggregations: product_id -> Array of rank details
    const productRankData: Record<
      string,
      Array<{
        keyword_id: string;
        momentumScore: number;
        rankToday: number;
        rankPrev: number;
      }>
    > = {};

    const keywordMomentums: Record<string, number> = {};

    for (const kwIdStr of keywordIds) {
      const snapsToday = snapshotsByKeyword[kwIdStr];
      const snaps7d = await this.rankSnapshotsService.find({
        date: sevenDaysAgoStr,
        keyword_id: kwIdStr,
      });

      const snaps7dByProduct: Record<string, typeof snaps7d[0]> = {};
      for (const s of snaps7d) {
        snaps7dByProduct[s.product_id.toString()] = s;
      }

      const productsWithMomentum: Array<{
        product_id: string;
        rank: number;
        momentumScore: number;
      }> = [];

      // 1. Process active products ranking today
      for (const snapToday of snapsToday) {
        const prodIdStr = snapToday.product_id.toString();
        const snapPrev = snaps7dByProduct[prodIdStr];

        let rankChange = 0;
        let rankVelocity = 0;

        if (snapPrev) {
          rankChange = snapPrev.rank - snapToday.rank;
          rankVelocity = rankChange / 7;
        }

        const product = await this.productsService.findById(snapToday.product_id);
        const firstSeenAt = product?.first_seen_at || (product as any)?.createdAt || new Date(date);
        const firstSeenDaysAgo = Math.max(
          0,
          Math.round((new Date(date).getTime() - new Date(firstSeenAt).getTime()) / (24 * 60 * 60 * 1000)),
        );
        const freshness = getFreshnessScore(firstSeenDaysAgo);

        const momentumScore = calculateRankMomentumScore(
          rankVelocity,
          rankChange,
          snapToday.rank,
          freshness,
        );

        productsWithMomentum.push({
          product_id: prodIdStr,
          rank: snapToday.rank,
          momentumScore,
        });

        if (!productRankData[prodIdStr]) {
          productRankData[prodIdStr] = [];
        }
        productRankData[prodIdStr].push({
          keyword_id: kwIdStr,
          momentumScore,
          rankToday: snapToday.rank,
          rankPrev: snapPrev ? snapPrev.rank : 0,
        });
      }

      // 2. Identify and process disappeared products (was top 50, now gone)
      for (const snap7d of snaps7d) {
        const prodIdStr = snap7d.product_id.toString();
        if (snap7d.rank <= 50 && !snapsToday.some((s) => s.product_id.toString() === prodIdStr)) {
          const rankChange = snap7d.rank - 250; // Negative change
          const rankVelocity = rankChange / 7;

          const product = await this.productsService.findById(snap7d.product_id);
          const firstSeenAt = product?.first_seen_at || (product as any)?.createdAt || new Date(date);
          const firstSeenDaysAgo = Math.max(
            0,
            Math.round((new Date(date).getTime() - new Date(firstSeenAt).getTime()) / (24 * 60 * 60 * 1000)),
          );
          const freshness = getFreshnessScore(firstSeenDaysAgo);

          const momentumScore = calculateRankMomentumScore(
            rankVelocity,
            rankChange,
            250,
            freshness,
          );

          if (!productRankData[prodIdStr]) {
            productRankData[prodIdStr] = [];
          }
          productRankData[prodIdStr].push({
            keyword_id: kwIdStr,
            momentumScore,
            rankToday: 250,
            rankPrev: snap7d.rank,
          });
        }
      }

      // Calculate Keyword Statistics
      const trackedProducts = snapsToday.length;
      const newProducts = snapsToday.filter(
        (s) => !snaps7dByProduct[s.product_id.toString()],
      ).length;

      let totalRankChange = 0;
      let topMoverCount = 0;
      for (const snapToday of snapsToday) {
        const snapPrev = snaps7dByProduct[snapToday.product_id.toString()];
        if (snapPrev) {
          const change = snapPrev.rank - snapToday.rank;
          totalRankChange += change;
          if (change >= 10) {
            topMoverCount++;
          }
        }
      }
      const avgRankChange = trackedProducts > 0 ? totalRankChange / trackedProducts : 0;

      // Keyword momentum formula
      const ratioScore = trackedProducts > 0 ? topMoverCount / trackedProducts : 0;
      const top10 = productsWithMomentum.sort((a, b) => a.rank - b.rank).slice(0, 10);
      const avgTopMomentum =
        top10.length > 0
          ? top10.reduce((sum, p) => sum + p.momentumScore, 0) / top10.length
          : 0;

      const normalizedKeywordMomentum = 0.5 * ratioScore + 0.5 * avgTopMomentum;
      const keywordMomentum = parseFloat((normalizedKeywordMomentum * 10).toFixed(2));

      keywordMomentums[kwIdStr] = keywordMomentum;

      // Upsert Keyword Daily Stats
      await this.keywordDailyStatsModel.findOneAndUpdate(
        { keyword_id: new Types.ObjectId(kwIdStr), date },
        {
          $set: {
            keyword_id: new Types.ObjectId(kwIdStr),
            date,
            tracked_products: trackedProducts,
            new_products: newProducts,
            avg_rank_change: parseFloat(avgRankChange.toFixed(2)),
            top_mover_count: topMoverCount,
            keyword_momentum: keywordMomentum,
          },
        },
        { upsert: true, new: true },
      );
    }

    // 3. Process Product Opportunity Scores
    const productIds = Object.keys(productRankData);
    for (const prodIdStr of productIds) {
      try {
        const records = productRankData[prodIdStr];
        const product = await this.productsService.findById(new Types.ObjectId(prodIdStr));
        if (!product) continue;

        // Compute average product momentum across all keywords where it appeared
        const sumProductMomentum = records.reduce((sum, r) => sum + Math.max(0, r.momentumScore), 0);
        const avgProductMomentum = sumProductMomentum / records.length;

        // productMomentum formula
        const productMomentum = Math.min(
          1.0,
          avgProductMomentum * Math.log10(1 + records.length),
        );

        // Average keyword momentum normalized to 0-1
        let sumKeywordMomentum = 0;
        for (const r of records) {
          sumKeywordMomentum += (keywordMomentums[r.keyword_id] || 0) / 10;
        }
        const keywordMomentum = sumKeywordMomentum / records.length;

        const priceFit = getPriceFitScore(product.price);
        const ratingScore = normalizeRating(product.rating);

        let contentPotential = 0.8;
        let aiSummary = '';
        let aiContentAngles: string[] = [];
        let aiWarnings: string[] = [];

        try {
          const aiReview = await this.aiService.getOrCreateReview(
            product,
            { price: product.price, rating: product.rating, sold: product.sold || 0 },
            date,
          );
          if (aiReview) {
            contentPotential = parseFloat(
              ((aiReview.pain_point_score + aiReview.viral_score + aiReview.content_angle_score) / 30).toFixed(4),
            );
            aiSummary = aiReview.summary || '';
            aiContentAngles = aiReview.content_angles || [];
            aiWarnings = aiReview.warnings || [];
          }
        } catch (err) {
          this.logger.debug(
            `[RankTrendEngine] AI review unavailable for product_id=${product._id}: ${err.message}`,
          );
        }

        // Saturation penalty
        const largeSold = Math.min(1.0, (product.historical_sold || 0) / 100000);
        const largeReviews = Math.min(1.0, (product.review_count || 0) / 20000);
        const saturationPenalty = parseFloat((0.6 * largeSold + 0.4 * largeReviews).toFixed(4));

        const score = calculateOpportunityScore(
          productMomentum,
          keywordMomentum,
          priceFit,
          ratingScore,
          contentPotential,
          saturationPenalty,
        );

        // Reasons & Labels
        const labels: ProductLabel[] = [];
        const reasons: string[] = [];

        // Checks
        const isDisappearedFromAll = records.every((r) => r.rankToday === 250);

        if (isDisappearedFromAll) {
          labels.push(ProductLabel.LOW_PRIORITY);
          reasons.push('Sản phẩm đã biến mất hoàn toàn khỏi kết quả tìm kiếm top 50.');
        } else {
          const maxRankImprovement = records.reduce((max, r) => {
            if (r.rankPrev > 0 && r.rankToday < 250) {
              const imp = r.rankPrev - r.rankToday;
              return imp > max ? imp : max;
            }
            return max;
          }, 0);

          if (maxRankImprovement >= 15 && productMomentum >= 0.15) {
            labels.push(ProductLabel.EARLY_TREND);
            reasons.push(`Tăng trưởng thứ hạng vượt bậc (tăng ${maxRankImprovement} vị trí) trong 7 ngày qua.`);
          }

          // Stability Check: if it ranks <= 10 for both today and 7 days ago on average
          const avgRankToday = records.reduce((sum, r) => sum + r.rankToday, 0) / records.length;
          const avgRankPrev = records.reduce((sum, r) => sum + (r.rankPrev || r.rankToday), 0) / records.length;
          if (avgRankToday <= 10 && avgRankPrev <= 10) {
            labels.push(ProductLabel.LOW_PRIORITY);
            reasons.push('Sản phẩm duy trì thứ hạng cao ổn định ở vị trí hàng đầu (không phải xu hướng mới nổi).');
          }
        }

        // Risky claims check
        const nameLower = product.canonical_name.toLowerCase();
        const riskyKeywords = ['giam can', 'giảm cân', 'tri mun', 'trị mụn', 'tri benh', 'trị bệnh', 'tang can', 'tăng cân', 'thuoc', 'thuốc'];
        if (riskyKeywords.some((kw) => nameLower.includes(kw))) {
          labels.push(ProductLabel.RISKY_CLAIM);
          reasons.push('Sản phẩm có từ khóa nhạy cảm hoặc nguy cơ quảng cáo thổi phồng (risky claim).');
        }

        if (product.rating > 0 && product.rating < 3.8) {
          labels.push(ProductLabel.BAD_QUALITY);
          reasons.push(`Cảnh báo chất lượng kém: Đánh giá ${product.rating} sao là quá thấp.`);
        }

        // Merge AI warning points
        if (aiWarnings && aiWarnings.length > 0) {
          aiWarnings.forEach((w) => {
            if (!reasons.includes(w)) {
              reasons.push(w);
            }
          });
        }

        if (reasons.length === 0) {
          if (score >= 7.0) {
            reasons.push('Sản phẩm có xu hướng tăng hạng tốt và các chỉ số phù hợp.');
          } else {
            reasons.push('Thứ hạng sản phẩm đi ngang hoặc tăng trưởng trung bình.');
          }
        }

        await this.rankBasedOpportunityModel.findOneAndUpdate(
          { product_id: product._id, date },
          {
            $set: {
              product_id: product._id,
              date,
              score,
              product_momentum: parseFloat(productMomentum.toFixed(4)),
              keyword_momentum: parseFloat(keywordMomentum.toFixed(4)),
              price_fit_score: priceFit,
              rating_score: ratingScore,
              content_potential_score: contentPotential,
              saturation_penalty: saturationPenalty,
              ai_summary: aiSummary,
              content_angles: aiContentAngles,
              warnings: aiWarnings,
              reasons,
              labels,
            },
          },
          { upsert: true, new: true },
        );

        opportunitiesCreated++;
      } catch (loopErr) {
        this.logger.error(
          `Error processing product trend calculations for product ID ${prodIdStr}: ${loopErr.message}`,
          loopErr.stack,
        );
      }
    }

    return {
      keywords_processed: keywordIds.length,
      opportunities_created: opportunitiesCreated,
    };
  }

  /**
   * Fetch top rank-based opportunities.
   */
  async findTopOpportunities(date: string, limit: number = 10): Promise<RankBasedOpportunityDocument[]> {
    return this.rankBasedOpportunityModel
      .find({ date })
      .sort({ score: -1 })
      .limit(limit)
      .populate('product_id')
      .exec();
  }

  /**
   * Fetch top trending keywords.
   */
  async findTopKeywords(date: string, limit: number = 10): Promise<KeywordDailyStatsDocument[]> {
    return this.keywordDailyStatsModel
      .find({ date })
      .sort({ keyword_momentum: -1 })
      .limit(limit)
      .populate('keyword_id')
      .exec();
  }
}
