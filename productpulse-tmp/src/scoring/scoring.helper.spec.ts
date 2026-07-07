import { scoreOpportunity, ScoreInput } from './scoring.helper';
import { ProductLabel } from '../common/enums/product-label.enum';

describe('Scoring Helper (scoreOpportunity)', () => {
  it('Case 1: High growth, not saturated (expected score >= 7.0, early_trend)', () => {
    const input: ScoreInput = {
      name: 'May massage dau goi mini',
      price: 189000,
      rating: 4.7,
      soldToday: 980,
      sold7DaysAgo: 500,
      reviewToday: 330,
      review7DaysAgo: 200,
      historicalSold: 2200,
      numberOfSimilarProducts: 35,
      contentScore: 0.85,
      firstSeenDaysAgo: 7,
    };

    const result = scoreOpportunity(input);

    expect(result.score).toBeGreaterThanOrEqual(7.0);
    expect(result.labels).toContain(ProductLabel.EARLY_TREND);
    expect(result.reasons.some((r) => r.includes('doanh số') || r.includes('đánh giá'))).toBe(true);
  });

  it('Case 2: Bestseller but saturated (expected lower score than Case 1, too_saturated)', () => {
    const case1Result = scoreOpportunity({
      name: 'May massage dau goi mini',
      price: 189000,
      rating: 4.7,
      soldToday: 980,
      sold7DaysAgo: 500,
      reviewToday: 330,
      review7DaysAgo: 200,
      historicalSold: 2200,
      numberOfSimilarProducts: 35,
      contentScore: 0.85,
      firstSeenDaysAgo: 7,
    });

    const input: ScoreInput = {
      name: 'May hut bui mini cam tay',
      price: 259000,
      rating: 4.6,
      soldToday: 9700,
      sold7DaysAgo: 9000,
      reviewToday: 1280,
      review7DaysAgo: 1200,
      historicalSold: 45000,
      numberOfSimilarProducts: 600,
      contentScore: 0.7,
      firstSeenDaysAgo: 90,
    };

    const result = scoreOpportunity(input);

    expect(result.score).toBeLessThan(case1Result.score);
    expect(result.labels).toContain(ProductLabel.TOO_SATURATED);
    expect(result.reasons.some((r) => r.includes('bán cực lớn') || r.includes('đối thủ'))).toBe(true);
  });

  it('Case 3: Low rating (expected quality penalty and warning)', () => {
    const input: ScoreInput = {
      name: 'Ao thun basic nam te',
      price: 150000,
      rating: 3.5, // below 3.8
      soldToday: 500,
      sold7DaysAgo: 400,
      reviewToday: 100,
      review7DaysAgo: 80,
      historicalSold: 1200,
      numberOfSimilarProducts: 10,
      contentScore: 0.6,
      firstSeenDaysAgo: 10,
    };

    const result = scoreOpportunity(input);

    expect(result.labels).toContain(ProductLabel.BAD_QUALITY);
    expect(result.reasons.some((r) => r.includes('chất lượng kém') || r.includes('Đánh giá 3.5'))).toBe(true);
  });

  it('Case 4: Tiny base protection (1 to 5 does not outrank 500 to 980)', () => {
    // 500 to 980
    const resultNormal = scoreOpportunity({
      name: 'San pham lon',
      price: 189000,
      rating: 4.7,
      soldToday: 980,
      sold7DaysAgo: 500,
      reviewToday: 330,
      review7DaysAgo: 200,
      historicalSold: 2200,
      firstSeenDaysAgo: 7,
    });

    // 1 to 5
    const resultTiny = scoreOpportunity({
      name: 'San pham ti hon',
      price: 189000,
      rating: 4.7,
      soldToday: 5,
      sold7DaysAgo: 1,
      reviewToday: 3,
      review7DaysAgo: 1,
      historicalSold: 10,
      firstSeenDaysAgo: 7,
    });

    // Normal product growth is statistically significant, tiny growth is not.
    // Therefore, normal velocity score should be higher.
    expect(resultNormal.metrics.velocityScore).toBeGreaterThan(resultTiny.metrics.velocityScore);
    expect(resultNormal.score).toBeGreaterThan(resultTiny.score);
  });

  it('detects risky claim words in name', () => {
    const input: ScoreInput = {
      name: 'Kem giam can cap toc', // contains 'giam can'
      price: 189000,
      rating: 4.7,
      soldToday: 500,
      sold7DaysAgo: 400,
      reviewToday: 100,
      review7DaysAgo: 80,
      historicalSold: 1200,
      firstSeenDaysAgo: 7,
    };

    const result = scoreOpportunity(input);
    expect(result.labels).toContain(ProductLabel.RISKY_CLAIM);
    expect(result.reasons.some((r) => r.includes('nhạy cảm') || r.includes('risky claim'))).toBe(true);
  });

  it('Multi-source: uses weighted formula when external signals are present', () => {
    const singleSourceInput: ScoreInput = {
      name: 'May massage dau goi mini',
      price: 189000,
      rating: 4.7,
      soldToday: 980,
      sold7DaysAgo: 500,
      reviewToday: 330,
      review7DaysAgo: 200,
      historicalSold: 2200,
      contentScore: 0.85,
      firstSeenDaysAgo: 7,
    };

    const multiSourceInput: ScoreInput = {
      ...singleSourceInput,
      // Multi-source signals with strong TikTok & ad signal
      tiktokTrendScore: 0.9,
      adSignalScore: 0.8,
      affiliateScore: 0.75,
      googleTrendScore: 0.7,
      riskScore: 0.0,
    };

    const singleResult = scoreOpportunity(singleSourceInput);
    const multiResult = scoreOpportunity(multiSourceInput);

    // Both should produce a valid score
    expect(singleResult.score).toBeGreaterThan(0);
    expect(multiResult.score).toBeGreaterThan(0);

    // Multi-source metrics should be stored in result
    expect(multiResult.metrics.tiktokTrendScore).toBe(0.9);
    expect(multiResult.metrics.adSignalScore).toBe(0.8);
    expect(multiResult.metrics.affiliateScore).toBe(0.75);
    expect(multiResult.metrics.googleTrendScore).toBe(0.7);
    expect(multiResult.metrics.riskScore).toBe(0.0);
  });

  it('Multi-source: falls back to single-source when no external signals', () => {
    const input: ScoreInput = {
      name: 'May massage dau goi mini',
      price: 189000,
      rating: 4.7,
      soldToday: 980,
      sold7DaysAgo: 500,
      reviewToday: 330,
      review7DaysAgo: 200,
      historicalSold: 2200,
      contentScore: 0.85,
      firstSeenDaysAgo: 7,
      // No tiktokTrendScore, adSignalScore, etc. — single source path
    };

    const result = scoreOpportunity(input);
    expect(result.score).toBeGreaterThanOrEqual(7.0);
    expect(result.metrics.tiktokTrendScore).toBeUndefined();
    expect(result.metrics.adSignalScore).toBeUndefined();
  });

  it('Multi-source: risk score penalizes final score', () => {
    const baseInput: ScoreInput = {
      name: 'San pham tot',
      price: 189000,
      rating: 4.0,
      soldToday: 500,
      sold7DaysAgo: 300,
      reviewToday: 100,
      review7DaysAgo: 60,
      historicalSold: 2000,
      tiktokTrendScore: 0.7,
      adSignalScore: 0.7,
      affiliateScore: 0.6,
      googleTrendScore: 0.6,
      riskScore: 0.0,
    };

    const riskyInput: ScoreInput = {
      ...baseInput,
      riskScore: 0.8, // high risk
    };

    const baseResult = scoreOpportunity(baseInput);
    const riskyResult = scoreOpportunity(riskyInput);

    expect(baseResult.score).toBeGreaterThan(riskyResult.score);
  });
});

