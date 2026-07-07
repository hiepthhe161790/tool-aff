# Scoring Algorithm

## Nguyen Tac

Dung scoring de uu tien san pham dang co co hoi, khong dung nhu "thuat toan than ky".

Mot san pham tot cho MMO/Affiliate can co:

- Demand dang tang.
- Rating khong qua te.
- Tong volume chua qua bao hoa.
- Gia phu hop voi hanh vi mua nhanh.
- Co pain point ro.
- De tao video/review.
- Co dau hieu advertiser dang chay lau ngay.
- Co hoa hong hoac bien loi nhuan du.

## Metrics Can Tinh

### sold_growth_7d

```ts
soldGrowth7d = (soldToday - sold7DaysAgo) / max(sold7DaysAgo, 10)
```

Dung `max(..., 10)` de tranh san pham tu 1 len 5 bi phong dai thanh 400%.

### review_growth_7d

```ts
reviewGrowth7d = (reviewToday - review7DaysAgo) / max(review7DaysAgo, 10)
```

Review growth thuong dang tin hon sold vi review kho ao hon con so sold hien thi.

### velocity_score

```ts
velocityScore = clamp01(
  0.55 * normalizeGrowth(soldGrowth7d) +
  0.45 * normalizeGrowth(reviewGrowth7d)
)
```

### quality_score

```ts
qualityScore = clamp01(
  0.7 * normalizeRating(rating) +
  0.3 * normalizeReviewBase(reviewCount)
)
```

### saturation_penalty

San pham qua lon co the da bao hoa.

```ts
saturationPenalty = clamp01(
  0.45 * normalizeLargeNumber(historicalSold, 10000, 100000) +
  0.35 * normalizeLargeNumber(reviewCount, 2000, 20000) +
  0.20 * normalizeLargeNumber(numberOfSimilarProducts, 50, 500)
)
```

### price_fit_score

Gia de mua nhanh tai Viet Nam thuong nam trong vung 99k-499k cho affiliate/dropshipping nho.

```ts
if price < 50000: priceFit = 0.35
if 50000 <= price < 99000: priceFit = 0.65
if 99000 <= price <= 499000: priceFit = 1.0
if 499000 < price <= 1200000: priceFit = 0.7
if price > 1200000: priceFit = 0.45
```

### ad_signal_score

Phase 2/3 moi co.

```ts
adSignalScore = clamp01(
  0.6 * normalizeLargeNumber(activeAdDays, 7, 60) +
  0.4 * normalizeLargeNumber(numberOfActiveAds, 1, 20)
)
```

Quang cao active lau ngay la tin hieu manh vi advertiser co xu huong tat ads neu khong co hieu qua. Day chi la suy luan, khong phai bang chung loi nhuan.

### content_score

Co the tinh ban dau bang rule, sau do them AI.

Rule MVP:

```ts
contentScore = average([
  hasClearPainPoint ? 1 : 0.4,
  hasBeforeAfterPotential ? 1 : 0.5,
  isVisuallyDemoable ? 1 : 0.5,
  hasManyReviewComplaints ? 0.8 : 0.6
])
```

AI phase:

- Pain point.
- Viral potential.
- Demo clarity.
- Trust risk.
- Claim risk.
- Hook ideas.

## Opportunity Score MVP

Cho phase Shopee only:

```ts
score =
  10 * (
    0.38 * velocityScore +
    0.22 * qualityScore +
    0.16 * priceFitScore +
    0.14 * contentScore +
    0.10 * freshnessScore -
    0.22 * saturationPenalty
  )
```

Clamp ket qua ve 0-10.

## Opportunity Score Da Nen Tang

Khi co TikTok/Meta/Trends:

```ts
score =
  10 * (
    0.25 * shopeeVelocityScore +
    0.20 * tiktokTrendScore +
    0.18 * adSignalScore +
    0.14 * affiliateScore +
    0.10 * qualityScore +
    0.08 * contentScore +
    0.05 * googleTrendScore -
    0.22 * saturationPenalty -
    0.10 * riskScore
  )
```

## Product Labels

Gan label de nguoi dung doc nhanh:

- `early_trend`: growth cao, total sold/review chua qua lon.
- `validated_winner`: growth vua/cao, ad signal manh, quality tot.
- `too_saturated`: sold/review qua lon, nhieu san pham tuong tu.
- `bad_quality`: rating thap, review complaint nhieu.
- `content_friendly`: de demo bang video ngan.
- `risky_claim`: lien quan y te, giam can, tri benh, tai chinh hoac claim nhay cam.

## Pseudocode

```ts
export function scoreOpportunity(input: ScoreInput): ScoreResult {
  const soldGrowth7d = growth(input.soldToday, input.sold7DaysAgo, 10);
  const reviewGrowth7d = growth(input.reviewToday, input.review7DaysAgo, 10);

  const velocityScore = clamp01(
    0.55 * normalizeGrowth(soldGrowth7d) +
    0.45 * normalizeGrowth(reviewGrowth7d)
  );

  const qualityScore = clamp01(
    0.7 * normalizeRating(input.rating) +
    0.3 * normalizeReviewBase(input.reviewToday)
  );

  const priceFitScore = getPriceFitScore(input.price);
  const saturationPenalty = getSaturationPenalty(input);
  const contentScore = input.contentScore ?? 0.6;
  const freshnessScore = getFreshnessScore(input.firstSeenDaysAgo);

  const rawScore =
    10 *
    (
      0.38 * velocityScore +
      0.22 * qualityScore +
      0.16 * priceFitScore +
      0.14 * contentScore +
      0.10 * freshnessScore -
      0.22 * saturationPenalty
    );

  return {
    score: clamp(rawScore, 0, 10),
    metrics: {
      soldGrowth7d,
      reviewGrowth7d,
      velocityScore,
      qualityScore,
      priceFitScore,
      saturationPenalty,
      contentScore,
      freshnessScore
    },
    reasons: buildReasons(...)
  };
}
```

