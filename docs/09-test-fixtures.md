# Test Fixtures

## Goal

The MVP must be testable without live crawling.

Create fixture files under:

```txt
test/fixtures/
  shopee/
    raw-search-day-1.json
    raw-search-day-4.json
    raw-search-day-7.json
  normalized/
    products.expected.json
    snapshots.expected.json
  scoring/
    score-inputs.json
    score-expected.json
```

## Shopee Raw Fixture Shape

Use simplified payloads first. The normalizer can later support real payloads.

```json
{
  "source": "shopee",
  "query": "may massage dau goi",
  "collected_at": "2026-07-01T06:00:00.000Z",
  "items": [
    {
      "itemid": "1001",
      "shopid": "501",
      "name": "May massage dau goi mini",
      "price": 189000,
      "rating_star": 4.7,
      "cmt_count": 200,
      "sold": 500,
      "historical_sold": 1800,
      "liked_count": 850,
      "shop_name": "Khoe Moi Ngay",
      "shop_location": "Ha Noi",
      "image": "https://example.com/image-1001.jpg",
      "url": "https://example.com/product/1001"
    },
    {
      "itemid": "1002",
      "shopid": "502",
      "name": "May hut bui mini cam tay",
      "price": 259000,
      "rating_star": 4.6,
      "cmt_count": 1200,
      "sold": 9000,
      "historical_sold": 45000,
      "liked_count": 9200,
      "shop_name": "Gia Dung Pro",
      "shop_location": "TP. Ho Chi Minh",
      "image": "https://example.com/image-1002.jpg",
      "url": "https://example.com/product/1002"
    },
    {
      "itemid": "1003",
      "shopid": "503",
      "name": "May lam sach kinh mat sieu am",
      "price": 329000,
      "rating_star": 4.8,
      "cmt_count": 35,
      "sold": 80,
      "historical_sold": 160,
      "liked_count": 90,
      "shop_name": "Optic Tools",
      "shop_location": "Ha Noi",
      "image": "https://example.com/image-1003.jpg",
      "url": "https://example.com/product/1003"
    }
  ]
}
```

## Multi-day Fixture Values

Use these values to test growth:

| Product | Day 1 Sold | Day 7 Sold | Day 1 Reviews | Day 7 Reviews | Expected Label |
| --- | ---: | ---: | ---: | ---: | --- |
| May massage dau goi mini | 500 | 980 | 200 | 330 | `early_trend` |
| May hut bui mini cam tay | 9000 | 9700 | 1200 | 1280 | `too_saturated` |
| May lam sach kinh mat sieu am | 80 | 210 | 35 | 70 | `early_trend` |
| Kem tri mun cap toc | 400 | 900 | 180 | 260 | `risky_claim` |
| Ao thun basic nam | 5000 | 5200 | 900 | 920 | `low_priority` |

## Scoring Test Cases

### Case 1: High growth, not saturated

Input:

```json
{
  "name": "May massage dau goi mini",
  "price": 189000,
  "rating": 4.7,
  "soldToday": 980,
  "sold7DaysAgo": 500,
  "reviewToday": 330,
  "review7DaysAgo": 200,
  "historicalSold": 2200,
  "numberOfSimilarProducts": 35,
  "contentScore": 0.85,
  "firstSeenDaysAgo": 7
}
```

Expected:

- Score >= 7.0.
- Contains `early_trend`.
- Contains reason about sold/review growth.

### Case 2: Bestseller but saturated

Input:

```json
{
  "name": "May hut bui mini cam tay",
  "price": 259000,
  "rating": 4.6,
  "soldToday": 9700,
  "sold7DaysAgo": 9000,
  "reviewToday": 1280,
  "review7DaysAgo": 1200,
  "historicalSold": 45000,
  "numberOfSimilarProducts": 600,
  "contentScore": 0.7,
  "firstSeenDaysAgo": 90
}
```

Expected:

- Score lower than Case 1.
- Contains `too_saturated`.

### Case 3: Low rating

Expected:

- Penalize products with rating below 3.8.
- Add reason/warning about quality risk.

### Case 4: Tiny base protection

Product growing from 1 sold to 5 sold should not outrank a product growing from 500 to 980.

## Required Tests

- `scoreOpportunity()` pure unit tests.
- `normalizeShopeeProduct()` fixture tests.
- Snapshot idempotency test.
- Opportunity reason builder test.
- API contract e2e smoke test for `/health` and `/opportunities/top`.

