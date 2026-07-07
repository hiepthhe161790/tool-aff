# Agent Build Plan

## Goal

Build a private ProductPulse MVP that collects Shopee product snapshots, scores growth opportunities, and sends a Telegram alert.

## Phase 0 - Scaffold

Deliverables:

- NestJS app.
- MongoDB connection.
- Redis connection.
- BullMQ setup.
- Config module with `.env`.
- Health endpoint.

Acceptance criteria:

- `npm run start:dev` starts app.
- `/health` returns ok.
- Mongo and Redis config are validated on startup.

## Phase 1 - Domain Model

Deliverables:

- Mongoose schemas or Prisma models for:
  - raw_records
  - products
  - product_snapshots
  - opportunities
- TypeScript DTOs and interfaces.
- Index definitions.

Acceptance criteria:

- Unit tests validate schema-level helpers.
- Unique index prevents duplicate snapshot per product/date.

## Phase 2 - Shopee Collector MVP

Deliverables:

- Collector interface.
- Shopee collector implementation.
- Query config by keyword/category.
- Rate limiter.
- Retry with exponential backoff.
- Raw record persistence.

Acceptance criteria:

- Can collect products for configured keywords.
- Saves raw records with source, query, collected_at, payload_hash.
- Does not crash entire job when one query fails.

Implementation note:

- Prefer public/allowed data access and stable exported/API-like sources when available.
- Do not implement captcha bypass or anti-bot evasion.
- Keep source adapter isolated so it can be replaced if the data access method changes.

## Phase 3 - Normalizer And Snapshots

Deliverables:

- Shopee raw payload to Product mapper.
- Upsert product by `{ source, platform_product_id }`.
- Create daily snapshot.
- Idempotent rerun for same date.

Acceptance criteria:

- Running same raw input twice does not duplicate product or snapshot.
- Snapshot stores sold, historical_sold, review_count, rating, price.

## Phase 4 - Scoring Engine

Deliverables:

- Pure TypeScript scoring functions.
- Opportunity generator job.
- Reason builder.
- Labels.

Acceptance criteria:

- Unit tests cover:
  - High growth low saturation product.
  - Bestseller but saturated product.
  - Low rating product.
  - New product with tiny base.
- Opportunity records include score, metrics, reasons.

## Phase 5 - Telegram Alerts

Deliverables:

- Telegram bot service.
- Daily top 10 message.
- Alert cooldown.
- Manual command `/top`.

Acceptance criteria:

- Message includes product name, score, growth, price, rating, reasons, URL.
- Fails gracefully if Telegram token is missing.

## Phase 6 - AI Review Layer

Deliverables:

- AI service abstraction.
- Prompt for product evaluation.
- Store `ai_reviews`.
- Merge AI content_score into opportunity score.

Acceptance criteria:

- AI output is validated by schema.
- Bad JSON or provider failure does not break scoring.

## Phase 7 - Multi-source Expansion

Order:

1. TikTok Creative Center collector.
2. Meta Ads Library collector.
3. Google Trends collector.
4. Affiliate commission source.

Acceptance criteria:

- New source writes raw_records first.
- Normalizer maps source-specific data into product/ad signal/trend signal collections.
- Scoring can run with missing sources.

## Suggested Folder Structure

```txt
src/
  app.module.ts
  config/
  database/
  queue/
  collectors/
    collector.interface.ts
    shopee/
    tiktok/
    meta-ads/
  raw-records/
  products/
  snapshots/
  scoring/
  opportunities/
  alerts/
    telegram/
  ai/
  common/
```

## Environment Variables

```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/productpulse
REDIS_HOST=localhost
REDIS_PORT=6379
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
COLLECTOR_DAILY_CRON=0 6 * * *
SCORING_DAILY_CRON=30 6 * * *
```

