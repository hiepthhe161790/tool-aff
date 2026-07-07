/**
 * Machine-readable product labels for quick human consumption.
 * See docs/03-scoring-algorithm.md → Product Labels.
 */
export enum ProductLabel {
  EARLY_TREND = 'early_trend',
  VALIDATED_WINNER = 'validated_winner',
  TOO_SATURATED = 'too_saturated',
  BAD_QUALITY = 'bad_quality',
  CONTENT_FRIENDLY = 'content_friendly',
  RISKY_CLAIM = 'risky_claim',
  LOW_PRIORITY = 'low_priority',
}
