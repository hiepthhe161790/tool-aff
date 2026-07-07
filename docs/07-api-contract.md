# API Contract

## Principles

- APIs are for operating the private MVP, not for public SaaS yet.
- Every mutation endpoint must be safe to rerun when practical.
- Long-running work should enqueue jobs and return a `job_id`.
- Responses should include enough data for Telegram, dashboard, and debugging.

## Common Response Shape

Success:

```json
{
  "ok": true,
  "data": {},
  "meta": {
    "request_id": "req_123",
    "timestamp": "2026-07-05T06:00:00.000Z"
  }
}
```

Error:

```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "date must be YYYY-MM-DD",
    "details": {}
  },
  "meta": {
    "request_id": "req_123",
    "timestamp": "2026-07-05T06:00:00.000Z"
  }
}
```

## Health

### GET `/health`

Returns app, MongoDB, and Redis status.

Response:

```json
{
  "ok": true,
  "data": {
    "status": "ok",
    "service": "productpulse-api",
    "mongo": "ok",
    "redis": "ok",
    "uptime_seconds": 120
  }
}
```

## Products

### GET `/products`

Query params:

- `source`: optional, e.g. `shopee`.
- `category`: optional.
- `q`: optional search text.
- `limit`: default `50`, max `200`.
- `cursor`: optional.

Response:

```json
{
  "ok": true,
  "data": [
    {
      "id": "product_id",
      "canonical_name": "May massage dau goi",
      "source": "shopee",
      "platform_product_id": "123_456",
      "shop_name": "Shop ABC",
      "price": 189000,
      "rating": 4.7,
      "review_count": 320,
      "sold": 900,
      "url": "https://example.com/product",
      "last_seen_at": "2026-07-05T06:00:00.000Z"
    }
  ],
  "meta": {
    "next_cursor": "cursor_abc"
  }
}
```

### GET `/products/:id`

Returns product detail with recent snapshots and latest opportunity.

Response:

```json
{
  "ok": true,
  "data": {
    "product": {},
    "snapshots": [],
    "latest_opportunity": {}
  }
}
```

## Snapshots

### GET `/products/:id/snapshots`

Query params:

- `from`: optional `YYYY-MM-DD`.
- `to`: optional `YYYY-MM-DD`.

Response:

```json
{
  "ok": true,
  "data": [
    {
      "date": "2026-07-05",
      "price": 189000,
      "rating": 4.7,
      "review_count": 320,
      "sold": 900,
      "historical_sold": 5000
    }
  ]
}
```

## Collection Jobs

### POST `/jobs/collect/shopee`

Enqueue Shopee collection.

Request:

```json
{
  "keywords": ["may massage dau goi", "may hut bui mini"],
  "category": "health",
  "limit_per_keyword": 100,
  "date": "2026-07-05"
}
```

Response:

```json
{
  "ok": true,
  "data": {
    "job_id": "job_collect_123",
    "status": "queued"
  }
}
```

### POST `/jobs/normalize`

Normalize raw records for a date/source.

Request:

```json
{
  "source": "shopee",
  "date": "2026-07-05"
}
```

### POST `/jobs/score`

Generate opportunities for a date.

Request:

```json
{
  "date": "2026-07-05",
  "source": "shopee"
}
```

### GET `/jobs/:id`

Returns job state.

Response:

```json
{
  "ok": true,
  "data": {
    "job_id": "job_collect_123",
    "name": "collect:shopee",
    "status": "completed",
    "progress": 100,
    "created_at": "2026-07-05T06:00:00.000Z",
    "finished_at": "2026-07-05T06:03:00.000Z",
    "result": {
      "raw_records_created": 500,
      "failed_queries": 0
    }
  }
}
```

## Opportunities

### GET `/opportunities/top`

Query params:

- `date`: required `YYYY-MM-DD`.
- `source`: optional.
- `category`: optional.
- `limit`: default `10`, max `100`.
- `min_score`: optional.

Response:

```json
{
  "ok": true,
  "data": [
    {
      "rank": 1,
      "product_id": "product_id",
      "name": "May massage dau goi",
      "score": 8.4,
      "trend_score": 8.9,
      "competition_score": 6.8,
      "metrics": {
        "sold_growth_7d": 0.8,
        "review_growth_7d": 0.42,
        "rating": 4.7,
        "review_count": 320,
        "sold": 900
      },
      "labels": ["early_trend", "content_friendly"],
      "reasons": [
        "Review tang 42% trong 7 ngay",
        "Sold tang 80% trong 7 ngay"
      ],
      "url": "https://example.com/product"
    }
  ]
}
```

## Alerts

### POST `/alerts/telegram/test`

Sends a test message to configured Telegram chat.

Response:

```json
{
  "ok": true,
  "data": {
    "sent": true
  }
}
```

### POST `/alerts/telegram/daily`

Sends top opportunities for a date.

Request:

```json
{
  "date": "2026-07-05",
  "limit": 10,
  "min_score": 6.5
}
```

## Admin Config MVP

### GET `/config/watchlist`

Returns configured keywords/categories.

### PUT `/config/watchlist`

Request:

```json
{
  "keywords": [
    {
      "keyword": "may massage dau goi",
      "category": "health",
      "enabled": true,
      "limit_per_day": 100
    }
  ]
}
```

