import {
  normalizeRankVelocity,
  normalizeRankChange,
  normalizeCurrentRank,
  getPriceFitScore,
  normalizeRating,
  getFreshnessScore,
  calculateRankMomentumScore,
  calculateOpportunityScore,
} from './rank-trend.helper';

describe('RankTrendHelper', () => {
  describe('normalizeRankVelocity', () => {
    it('returns 0 for negative or zero velocity', () => {
      expect(normalizeRankVelocity(-5)).toBe(0);
      expect(normalizeRankVelocity(0)).toBe(0);
    });

    it('scales velocity by dividing by 10 and clamping at 1.0', () => {
      expect(normalizeRankVelocity(5)).toBe(0.5);
      expect(normalizeRankVelocity(10)).toBe(1.0);
      expect(normalizeRankVelocity(15)).toBe(1.0);
    });
  });

  describe('normalizeRankChange', () => {
    it('returns 0 for negative or zero change', () => {
      expect(normalizeRankChange(-10)).toBe(0);
      expect(normalizeRankChange(0)).toBe(0);
    });

    it('scales change by dividing by 50 and clamping at 1.0', () => {
      expect(normalizeRankChange(25)).toBe(0.5);
      expect(normalizeRankChange(50)).toBe(1.0);
      expect(normalizeRankChange(75)).toBe(1.0);
    });
  });

  describe('normalizeCurrentRank', () => {
    it('maps ranks correctly to brackets', () => {
      expect(normalizeCurrentRank(5)).toBe(1.0);
      expect(normalizeCurrentRank(15)).toBe(0.9);
      expect(normalizeCurrentRank(45)).toBe(0.75);
      expect(normalizeCurrentRank(80)).toBe(0.55);
      expect(normalizeCurrentRank(150)).toBe(0.35);
      expect(normalizeCurrentRank(300)).toBe(0.15);
    });
  });

  describe('getPriceFitScore', () => {
    it('returns appropriate score depending on price ranges', () => {
      expect(getPriceFitScore(20000)).toBe(0.35);
      expect(getPriceFitScore(80000)).toBe(0.65);
      expect(getPriceFitScore(250000)).toBe(1.0);
      expect(getPriceFitScore(800000)).toBe(0.7);
      expect(getPriceFitScore(2000000)).toBe(0.45);
    });
  });

  describe('normalizeRating', () => {
    it('returns default score for unrated products (0)', () => {
      expect(normalizeRating(0)).toBe(0.8);
    });

    it('normalizes rating between 3.0 and 5.0', () => {
      expect(normalizeRating(4.0)).toBe(0.5);
      expect(normalizeRating(5.0)).toBe(1.0);
      expect(normalizeRating(2.0)).toBe(0);
    });
  });

  describe('getFreshnessScore', () => {
    it('returns default for undefined', () => {
      expect(getFreshnessScore(undefined)).toBe(0.5);
    });

    it('returns decayed freshness based on age', () => {
      expect(getFreshnessScore(0)).toBe(1.0);
      expect(getFreshnessScore(45)).toBe(0.5);
      expect(getFreshnessScore(90)).toBe(0.0);
      expect(getFreshnessScore(100)).toBe(0.0);
    });
  });

  describe('calculateRankMomentumScore', () => {
    it('computes correct weighted rank momentum', () => {
      // velocity = 5 (norm = 0.5)
      // change = 25 (norm = 0.5)
      // currentRank = 15 (norm = 0.9)
      // freshness = 0.5
      // momentum = 0.45*0.5 + 0.25*0.5 + 0.20*0.9 + 0.10*0.5 = 0.225 + 0.125 + 0.18 + 0.05 = 0.58
      const score = calculateRankMomentumScore(5, 25, 15, 0.5);
      expect(score).toBeCloseTo(0.58);
    });
  });

  describe('calculateOpportunityScore', () => {
    it('computes opportunity score, clamps and rounds to 2 decimals', () => {
      // productMomentum = 0.8
      // keywordMomentum = 0.7
      // priceFit = 1.0
      // rating = 0.9
      // content = 0.8
      // saturation = 0.2
      // raw = 10 * (0.4*0.8 + 0.25*0.7 + 0.15*1.0 + 0.1*0.9 + 0.1*0.8 - 0.2*0.2)
      //     = 10 * (0.32 + 0.175 + 0.15 + 0.09 + 0.08 - 0.04) = 10 * 0.775 = 7.75
      const score = calculateOpportunityScore(0.8, 0.7, 1.0, 0.9, 0.8, 0.2);
      expect(score).toBe(7.75);
    });
  });
});
