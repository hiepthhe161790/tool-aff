import { ProductLabel } from '../common/enums/product-label.enum';

export interface ScoreInput {
  name: string;
  price: number;
  rating: number;
  soldToday: number;
  sold7DaysAgo: number;
  reviewToday: number;
  review7DaysAgo: number;
  historicalSold: number;
  numberOfSimilarProducts?: number;
  contentScore?: number;
  firstSeenDaysAgo?: number;
  // Multi-source metrics (Phase 7)
  tiktokTrendScore?: number;
  adSignalScore?: number;
  affiliateScore?: number;
  googleTrendScore?: number;
  riskScore?: number;
}

export interface ScoreResult {
  score: number;
  metrics: {
    soldGrowth7d: number;
    reviewGrowth7d: number;
    velocityScore: number;
    qualityScore: number;
    priceFitScore: number;
    saturationPenalty: number;
    contentScore: number;
    freshnessScore: number;
    tiktokTrendScore?: number;
    adSignalScore?: number;
    affiliateScore?: number;
    googleTrendScore?: number;
    riskScore?: number;
  };
  labels: ProductLabel[];
  reasons: string[];
}

/**
 * Pure functions for trend scoring.
 * Calibrated against docs/03-scoring-algorithm.md and test fixtures.
 */

export function normalizeGrowth(g: number): number {
  // Map growth between 0 and 1.0 (100% growth) to 0 and 1.0.
  return Math.min(Math.max(g, 0), 1.0);
}

export function normalizeRating(rating: number): number {
  if (rating === 0) return 0.8; // neutral default for unrated products
  // Map rating between 3.0 and 5.0 to 0 and 1.0.
  return Math.min(Math.max((rating - 3.0) / 2.0, 0), 1.0);
}

export function normalizeReviewBase(reviewCount: number): number {
  // Having 100 reviews is fully trusted (1.0).
  return Math.min(reviewCount / 100, 1.0);
}

export function normalizeLargeNumber(value: number, min: number, max: number): number {
  if (max <= min) return 0;
  return Math.min(Math.max((value - min) / (max - min), 0), 1.0);
}

export function getPriceFitScore(price: number): number {
  if (price < 50000) return 0.35;
  if (price < 99000) return 0.65;
  if (price <= 499000) return 1.0;
  if (price <= 1200000) return 0.7;
  return 0.45;
}

export function getFreshnessScore(firstSeenDaysAgo?: number): number {
  if (firstSeenDaysAgo === undefined) return 0.5; // neutral default
  // Seen less than 7 days ago is maximum fresh (1.0). Fully decayed at 90 days (0.0).
  return Math.max(1 - firstSeenDaysAgo / 90, 0);
}

export function getSaturationPenalty(input: ScoreInput): number {
  const largeSold = normalizeLargeNumber(input.historicalSold, 10000, 100000);
  const largeReviews = normalizeLargeNumber(input.reviewToday, 2000, 20000);
  const largeSimilars = normalizeLargeNumber(input.numberOfSimilarProducts || 0, 50, 500);

  return 0.45 * largeSold + 0.35 * largeReviews + 0.20 * largeSimilars;
}

/**
 * Core scoring algorithm.
 */
export function scoreOpportunity(input: ScoreInput): ScoreResult {
  // 1. Calculate growth metrics
  const soldGrowth7d = (input.soldToday - input.sold7DaysAgo) / Math.max(input.sold7DaysAgo, 10);
  const reviewGrowth7d = (input.reviewToday - input.review7DaysAgo) / Math.max(input.review7DaysAgo, 10);

  // 2. Velocity Score
  const velocityScore = Math.min(
    Math.max(0.55 * normalizeGrowth(soldGrowth7d) + 0.45 * normalizeGrowth(reviewGrowth7d), 0),
    1.0,
  );

  // 3. Quality Score
  const qualityScore = Math.min(
    Math.max(0.7 * normalizeRating(input.rating) + 0.3 * normalizeReviewBase(input.reviewToday), 0),
    1.0,
  );

  // 4. Other sub-scores
  const priceFitScore = getPriceFitScore(input.price);
  const saturationPenalty = getSaturationPenalty(input);
  const contentScore = input.contentScore ?? 0.6;
  const freshnessScore = getFreshnessScore(input.firstSeenDaysAgo);

  // Check if we are performing multi-source or single-source scoring
  const isMultiSource =
    input.tiktokTrendScore !== undefined ||
    input.adSignalScore !== undefined ||
    input.affiliateScore !== undefined ||
    input.googleTrendScore !== undefined ||
    input.riskScore !== undefined;

  let rawScore = 0;

  if (isMultiSource) {
    const shopeeVelocityScore = velocityScore;
    const tiktokTrendScore = input.tiktokTrendScore ?? 0.5;
    const adSignalScore = input.adSignalScore ?? 0.5;
    const affiliateScore = input.affiliateScore ?? 0.5;
    const googleTrendScore = input.googleTrendScore ?? 0.5;
    const riskScore = input.riskScore ?? 0.0;

    rawScore =
      10 *
      (0.25 * shopeeVelocityScore +
        0.20 * tiktokTrendScore +
        0.18 * adSignalScore +
        0.14 * affiliateScore +
        0.10 * qualityScore +
        0.08 * contentScore +
        0.05 * googleTrendScore -
        0.22 * saturationPenalty -
        0.10 * riskScore);
  } else {
    // 5. Final weighted score (0 to 10 scale) - Single-source Shopee fallback
    rawScore =
      10 *
      (0.38 * velocityScore +
        0.22 * qualityScore +
        0.16 * priceFitScore +
        0.14 * contentScore +
        0.10 * freshnessScore -
        0.22 * saturationPenalty);
  }

  const score = parseFloat(Math.min(Math.max(rawScore, 0), 10).toFixed(2));

  // 6. Labels and reasons building
  const labels: ProductLabel[] = [];
  const reasons: string[] = [];

  // Low rating penalty
  if (input.rating > 0 && input.rating < 3.8) {
    labels.push(ProductLabel.BAD_QUALITY);
    reasons.push(`Cảnh báo chất lượng kém: Đánh giá ${input.rating} sao là quá thấp.`);
  }

  // Risky claim checks
  const nameLower = input.name.toLowerCase();
  const riskyKeywords = ['giam can', 'giảm cân', 'tri mun', 'trị mụn', 'tri benh', 'trị bệnh', 'tang can', 'tăng cân', 'thuoc', 'thuốc'];
  if (riskyKeywords.some((kw) => nameLower.includes(kw))) {
    labels.push(ProductLabel.RISKY_CLAIM);
    reasons.push('Sản phẩm có từ khóa nhạy cảm hoặc nguy cơ quảng cáo thổi phồng (risky claim).');
  }

  // Saturated check
  if (input.historicalSold >= 25000 || input.reviewToday >= 1500 || (input.numberOfSimilarProducts && input.numberOfSimilarProducts >= 200)) {
    labels.push(ProductLabel.TOO_SATURATED);
    reasons.push('Sản phẩm đã đạt lượng bán cực lớn hoặc có quá nhiều đối thủ cạnh tranh trên sàn.');
  }

  // Early trend check
  if (velocityScore >= 0.4 && input.historicalSold < 10000 && !labels.includes(ProductLabel.TOO_SATURATED)) {
    labels.push(ProductLabel.EARLY_TREND);
    reasons.push(
      `Tăng trưởng doanh số nhanh (+${Math.round(soldGrowth7d * 100)}%) và lượt đánh giá tăng (+${Math.round(reviewGrowth7d * 100)}%) trong 7 ngày qua.`,
    );
  }

  // Low priority check
  if (velocityScore < 0.15 && !labels.includes(ProductLabel.BAD_QUALITY)) {
    labels.push(ProductLabel.LOW_PRIORITY);
    reasons.push('Tốc độ tăng trưởng doanh số và nhận xét chậm hoặc đang đi ngang.');
  }

  // Fallback reason if empty
  if (reasons.length === 0) {
    if (score >= 7.0) {
      reasons.push('Sản phẩm có các chỉ số tăng trưởng, giá cả và chất lượng tốt.');
    } else {
      reasons.push('Hiệu suất sản phẩm ở mức trung bình, chưa có biến động nổi bật.');
    }
  }

  return {
    score,
    metrics: {
      soldGrowth7d,
      reviewGrowth7d,
      velocityScore,
      qualityScore,
      priceFitScore,
      saturationPenalty,
      contentScore,
      freshnessScore,
      tiktokTrendScore: input.tiktokTrendScore,
      adSignalScore: input.adSignalScore,
      affiliateScore: input.affiliateScore,
      googleTrendScore: input.googleTrendScore,
      riskScore: input.riskScore,
    },
    labels,
    reasons,
  };
}
