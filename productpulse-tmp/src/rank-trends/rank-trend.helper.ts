export function normalizeRankVelocity(velocity: number): number {
  if (velocity <= 0) return 0;
  // An improvement velocity of 10 rank positions per day is considered maximum (1.0)
  return Math.min(1.0, velocity / 10);
}

export function normalizeRankChange(change: number): number {
  if (change <= 0) return 0;
  // A total rank change of 50 positions is mapped to 1.0
  return Math.min(1.0, change / 50);
}

export function normalizeCurrentRank(rank: number): number {
  if (rank <= 10) return 1.0;
  if (rank <= 20) return 0.9;
  if (rank <= 50) return 0.75;
  if (rank <= 100) return 0.55;
  if (rank <= 200) return 0.35;
  return 0.15;
}

export function getPriceFitScore(price: number): number {
  if (price < 50000) return 0.35;
  if (price < 99000) return 0.65;
  if (price <= 499000) return 1.0;
  if (price <= 1200000) return 0.7;
  return 0.45;
}

export function normalizeRating(rating: number): number {
  if (rating === 0) return 0.8;
  return Math.min(Math.max((rating - 3.0) / 2.0, 0), 1.0);
}

export function getFreshnessScore(firstSeenDaysAgo?: number): number {
  if (firstSeenDaysAgo === undefined) return 0.5;
  return Math.max(1 - firstSeenDaysAgo / 90, 0);
}

export function calculateRankMomentumScore(
  velocity: number,
  change: number,
  currentRank: number,
  freshness: number,
): number {
  return (
    0.45 * normalizeRankVelocity(velocity) +
    0.25 * normalizeRankChange(change) +
    0.20 * normalizeCurrentRank(currentRank) +
    0.10 * freshness
  );
}

export function calculateOpportunityScore(
  productMomentum: number,
  keywordMomentum: number,
  priceFit: number,
  rating: number,
  content: number,
  saturation: number,
): number {
  const rawScore =
    10 *
    (0.40 * productMomentum +
      0.25 * keywordMomentum +
      0.15 * priceFit +
      0.10 * rating +
      0.10 * content -
      0.20 * saturation);
  return parseFloat(Math.min(Math.max(rawScore, 0), 10).toFixed(2));
}
