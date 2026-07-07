# Rank-Based Affiliate Trend Hunter Implementation Plan

## Verdict

This idea is realistic if it is implemented as a rank-based intelligence MVP first.

It is not realistic if the team tries to build the full "Bloomberg Terminal for Affiliate Marketing" immediately.

The practical core is:

> Track product rank movement across keywords over time, then detect products gaining visibility faster than competitors.

This avoids depending on Shopee sales count, which is often unavailable, unstable, delayed, or blocked.

## Recommended Product Direction

Build the product in this order:

1. Rank Tracker
2. Trend Detector
3. Affiliate Opportunity Scorer
4. Content Recommendation Assistant
5. Multi-source Intelligence Platform
6. SaaS

Do not start with AI agents, Elasticsearch, vector database, microservices, or payment.

## What Is Realistic

Realistic now:

- Keyword management.
- Crawl/import jobs.
- Product rank snapshots.
- Rank velocity.
- Product momentum.
- Keyword momentum.
- Telegram alerts.
- Opportunity dashboard.
- CSV/Excel/JSON import.
- Manual validation workflow.

Realistic after data exists:

- Affiliate score.
- Product opportunity score.
- Competitor tracking.
- Trend reports.
- AI content ideas.
- AI product insight summaries.

Realistic only after product-market validation:

- Full SaaS subscription.
- API access.
- Agency plans.
- Enterprise plans.
- Multi-marketplace support.
- AI agent system.
- Vector database and RAG.

## What Is Risky

### Shopee DOM Scraper

Rendered DOM collection can work for public pages, but it is fragile:

- Page layout changes break parsers.
- Anti-bot systems may block aggressive automation.
- Search results can vary by location, account, device, and personalization.
- Data may be incomplete.
- Running many jobs from server IPs can fail.

Implementation rules:

- Respect platform rules and robots/policies.
- Use conservative rate limits.
- Do not implement captcha bypass.
- Do not implement stealth evasion.
- Do not use stolen cookies or account rotation.
- Support import/manual data so the system is not dependent on scraping.

### Big AI Scope

AI should not be the core until rank data proves useful.

Bad order:

```txt
AI copilot -> agents -> prediction -> data
```

Good order:

```txt
data -> rank snapshots -> scoring -> manual validation -> AI assistance
```

## MVP Definition

The MVP answers:

> Which products are rising fastest for tracked keywords?

MVP user:

- Solo affiliate marketer.

MVP input:

- Keywords.
- Search result snapshots.
- Imported marketplace files.

MVP output:

- Trending products.
- Trending keywords.
- Rank changes.
- Telegram alert.

## MVP Architecture

```mermaid
flowchart TD
  User["User / Admin"] --> Keywords["Keyword Management"]
  Keywords --> Jobs["Crawl / Import Jobs"]
  Jobs --> Raw["Raw Records"]
  Raw --> Normalize["Normalizer"]
  Normalize --> Products["Products"]
  Normalize --> RankSnapshots["Rank Snapshots"]
  RankSnapshots --> TrendEngine["Trend Detection Engine"]
  Products --> TrendEngine
  TrendEngine --> Opportunities["Opportunities"]
  Opportunities --> Telegram["Telegram Alerts"]
  Opportunities --> Dashboard["Admin Dashboard"]
```

## Implementation Scope For Vibe Code

### Must Build Now

- Keyword CRUD.
- Import CSV/JSON product search results.
- Raw record persistence.
- Product identity normalization.
- Rank snapshot persistence.
- Rank velocity calculation.
- Product momentum calculation.
- Keyword momentum calculation.
- Top trending products endpoint.
- Telegram daily alert.
- Basic dashboard cards/tables if dashboard already exists.

### Must Not Build Now

- Payment.
- Multi-tenant SaaS.
- Complex AI agents.
- RAG.
- Vector database.
- Elasticsearch.
- Enterprise plans.
- API marketplace.
- Full microservice split.

## Data Model Additions

The existing system already has products, snapshots, raw records, opportunities, ad signals, and trend signals.

Add these if missing.

### keywords

```json
{
  "_id": "ObjectId",
  "keyword": "may massage dau goi",
  "category": "health",
  "platform": "shopee",
  "enabled": true,
  "priority": 1,
  "crawl_limit": 100,
  "created_at": "2026-07-06T00:00:00.000Z",
  "updated_at": "2026-07-06T00:00:00.000Z"
}
```

Indexes:

- `{ platform: 1, keyword: 1 }` unique.
- `{ enabled: 1, priority: -1 }`

### rank_snapshots

```json
{
  "_id": "ObjectId",
  "product_id": "ObjectId",
  "keyword_id": "ObjectId",
  "platform": "shopee",
  "date": "2026-07-06",
  "rank": 12,
  "page": 1,
  "position": 12,
  "price": 189000,
  "rating": 4.7,
  "discount": 20,
  "search_result_url": "https://...",
  "raw_record_id": "ObjectId",
  "collected_at": "2026-07-06T06:00:00.000Z"
}
```

Indexes:

- `{ product_id: 1, keyword_id: 1, date: 1 }` unique.
- `{ keyword_id: 1, date: -1, rank: 1 }`
- `{ product_id: 1, date: -1 }`

### keyword_daily_stats

```json
{
  "_id": "ObjectId",
  "keyword_id": "ObjectId",
  "date": "2026-07-06",
  "tracked_products": 100,
  "new_products": 18,
  "avg_rank_change": -4.2,
  "top_mover_count": 12,
  "keyword_momentum": 7.8
}
```

Indexes:

- `{ keyword_id: 1, date: 1 }` unique.
- `{ date: -1, keyword_momentum: -1 }`

## Algorithms

### Rank Change

Lower rank is better.

```ts
rankChange = previousRank - currentRank;
```

Example:

```txt
previousRank = 150
currentRank = 12
rankChange = 138
```

Positive means improvement.

### Rank Velocity

```ts
rankVelocity = (rank7DaysAgo - rankToday) / max(daysBetween, 1);
```

Example:

```txt
Day 1 rank 150
Day 7 rank 12
Velocity = 23 positions per day
```

### Rank Momentum Score

```ts
rankMomentumScore =
  0.45 * normalizeRankVelocity(rankVelocity) +
  0.25 * normalizeRankChange(rankChange7d) +
  0.20 * normalizeCurrentRank(currentRank) +
  0.10 * freshnessScore;
```

### normalizeCurrentRank

```ts
if rank <= 10: return 1.0
if rank <= 20: return 0.9
if rank <= 50: return 0.75
if rank <= 100: return 0.55
if rank <= 200: return 0.35
return 0.15
```

### Product Momentum

Products can rank for multiple keywords.

```ts
productMomentum =
  average(rankMomentumScore across keywords) *
  log10(1 + numberOfKeywordsWhereProductAppears);
```

### Keyword Momentum

```ts
keywordMomentum =
  0.50 * averageTopMoverVelocity +
  0.25 * newProductRatio +
  0.25 * topRankVolatility;
```

### Opportunity Score MVP

```ts
opportunityScore =
  10 * (
    0.40 * productMomentum +
    0.25 * keywordMomentum +
    0.15 * priceFitScore +
    0.10 * ratingScore +
    0.10 * contentPotentialScore -
    0.20 * saturationPenalty
  );
```

Clamp result to 0-10.

## API Contract

### Keywords

```txt
GET    /keywords
POST   /keywords
PATCH  /keywords/:id
DELETE /keywords/:id
```

### Imports

```txt
POST /imports/search-results/json
POST /imports/search-results/csv
POST /imports/search-results/excel
```

JSON import request:

```json
{
  "platform": "shopee",
  "keyword": "may massage dau goi",
  "date": "2026-07-06",
  "items": [
    {
      "rank": 12,
      "name": "May massage dau goi mini",
      "url": "https://...",
      "image_url": "https://...",
      "price": 189000,
      "discount": 20,
      "rating": 4.7,
      "shop_name": "Shop ABC",
      "location": "Ha Noi"
    }
  ]
}
```

### Rank Analytics

```txt
GET /rank-snapshots?keyword_id=&date=
GET /trends/products/top?date=&window=7d
GET /trends/keywords/top?date=&window=7d
GET /opportunities/rank-based/top?date=&window=7d
```

### Alerts

```txt
POST /alerts/telegram/rank-trends
```

## Event Flow

```mermaid
sequenceDiagram
  participant Admin
  participant API
  participant ImportJob
  participant DB
  participant TrendEngine
  participant Telegram

  Admin->>API: Import search result JSON/CSV
  API->>DB: Save raw_records
  API->>ImportJob: Enqueue normalize job
  ImportJob->>DB: Upsert products
  ImportJob->>DB: Upsert rank_snapshots
  ImportJob->>TrendEngine: Enqueue rank scoring
  TrendEngine->>DB: Read rank history
  TrendEngine->>DB: Write opportunities
  TrendEngine->>Telegram: Send top movers
```

## Queue Design

Queues:

- `import`
- `collect`
- `normalize`
- `rank-score`
- `alert`

Jobs:

- `import.search_results`
- `normalize.rank_snapshots`
- `score.rank_trends`
- `alert.telegram_rank_trends`

## Suggested Folder Structure

```txt
src/
  keywords/
  imports/
    search-results/
  rank-snapshots/
  rank-trends/
    rank-trend.service.ts
    rank-trend.helper.ts
    rank-trend.controller.ts
    jobs/
  opportunities/
  alerts/
```

## Implementation Phases

### Phase R1 - Rank Data Foundation

Goal:

Create keyword and rank snapshot foundation.

Tasks:

- Add `keywords` collection.
- Add `rank_snapshots` collection.
- Add keyword CRUD API.
- Add rank snapshot service.
- Add indexes.
- Add tests.

Acceptance:

- Can create keyword.
- Can save rank snapshots for one keyword/date.
- Duplicate product/keyword/date snapshot is idempotent.

### Phase R2 - Import Engine

Goal:

Support rank data without relying on live scraping.

Tasks:

- Add JSON import endpoint.
- Add CSV import endpoint.
- Parse rows into raw_records.
- Normalize imported rows into products and rank_snapshots.
- Add fixture files.

Acceptance:

- Import 100 products for one keyword.
- Re-import same file without duplicates.
- Products and rank snapshots are queryable.

### Phase R3 - Rank Trend Engine

Goal:

Detect rising products.

Tasks:

- Implement rank change.
- Implement rank velocity.
- Implement product momentum.
- Implement keyword momentum.
- Implement rank-based opportunity score.
- Store rank-based opportunities.

Acceptance:

- Product moving from rank 150 to 12 scores high.
- Product staying rank 5 for many days is marked stable, not emerging.
- Product disappearing from results is penalized.

### Phase R4 - Alerts And Dashboard

Goal:

Make the output actionable.

Tasks:

- Add top rank movers endpoint.
- Add Telegram rank trend alert.
- Add dashboard table/cards if dashboard exists.

Acceptance:

- Telegram shows top 10 rising products.
- Each item includes keyword, previous rank, current rank, velocity, score, URL.

### Phase R5 - AI Assistant

Goal:

Add AI only after rank trend data works.

Tasks:

- Summarize why product is rising.
- Generate content angles.
- Generate TikTok/Facebook/SEO hooks.
- Add claim-risk warnings.

Acceptance:

- AI output is optional.
- Scoring works without AI.
- AI failure does not break alerts.

## Vibe Code Master Prompt

Use this prompt with Copilot, Cursor, Antigravity, or another coding agent:

```txt
You are a senior NestJS architect.

Read:
- README.md
- AGENTS.md
- docs/00-product-vision.md
- docs/01-system-architecture.md
- docs/02-data-model.md
- docs/03-scoring-algorithm.md
- docs/04-agent-build-plan.md
- docs/06-compliance-and-safety.md
- docs/07-api-contract.md
- docs/10-mvp-acceptance.md
- docs/11-rank-based-affiliate-trend-implementation.md

Goal:
Implement Rank-Based Affiliate Trend Hunter without adding unsafe scraping or anti-bot bypass.

Important:
- Do not implement captcha bypass.
- Do not implement account rotation.
- Do not implement stealth evasion.
- Do not rely on browser cookies.
- Build import-first rank intelligence.
- Keep existing Shopee collector optional.
- Use public/allowed data sources and manual imports.

Start with Phase R1 only:
- Add keywords module.
- Add rank_snapshots module.
- Add keyword CRUD.
- Add rank snapshot service.
- Add MongoDB schemas and indexes.
- Add tests.
- Do not build AI.
- Do not build SaaS billing.
- Do not build Elasticsearch.
- Do not build microservices.

After Phase R1, run:
- npm.cmd run build
- npm.cmd run test
- npm.cmd run test:e2e

Report:
- Files created/changed.
- How to test.
- Which acceptance criteria passed.
- What should be Phase R2.
```

## Business Strategy

Start as a private tool, not SaaS.

Validation target:

- Track 20-50 keywords.
- Import/crawl top 100 results per keyword daily.
- Run for 14 days.
- Identify at least 10 rising products.
- Manually validate TikTok/Meta/Shopee Affiliate availability.
- Test content for 3-5 products.

Only consider SaaS if:

- Alerts are useful at least 3 days per week.
- Manual validation confirms real opportunities.
- Users would pay for weekly trend reports.
- Data acquisition is stable and compliant.

## Pricing If SaaS Later

Early SaaS pricing:

- Solo: 199k-299k VND/month.
- Pro: 499k-999k VND/month.
- Team: 1.5m-3m VND/month.
- Reports/API: later.

Do not price before proving signal quality.

## Final Recommendation

This is a good pivot from sales-based scraping to rank-based trend intelligence.

The next implementation should be:

```txt
Keyword -> Search Result Import -> Rank Snapshot -> Rank Velocity -> Telegram Alert
```

If this simple loop finds useful products, continue.

If it does not, do not build the AI/SaaS layers yet.

Đúng vậy ạ, toàn bộ phạm vi MVP được đề xuất trong tài liệu docs/11-rank-based-affiliate-trend-implementation.md đã được triển khai đầy đủ và chính xác:

Các phần đã hoàn thành theo tài liệu:
Phần cấu trúc dữ liệu bổ sung (Data Model Additions):

Keywords: Đã có sẵn module quản lý từ khóa.
Rank Snapshots: Lưu trữ lịch sử thứ hạng của sản phẩm theo từ khóa và ngày (src/rank-snapshots/).
Keyword Daily Stats: Lưu trữ thống kê động lực (momentum) của từ khóa (KeywordDailyStats).
Rank-Based Opportunity: Lưu trữ điểm cơ hội sản phẩm kèm các lý do, nhãn cảnh báo tiếng Việt và dữ liệu AI (RankBasedOpportunity).
Quy trình nhập dữ liệu (Import Engine):

Đã triển khai bộ chuẩn hóa và nhập dữ liệu từ tệp JSON/CSV kết quả tìm kiếm của Shopee.
Chuyển đổi dữ liệu thô thành thông tin sản phẩm (Product) và lưu trữ lịch sử thứ hạng (RankSnapshot).
Thuật toán tính toán xu hướng (Trend Engine):

Rank Velocity & Change: Tính toán tốc độ thay đổi thứ hạng trong chu kỳ 7 ngày.
Product Momentum: Áp dụng công thức logarithmic scaling để tính toán động lực sản phẩm xuất hiện trên nhiều từ khóa.
Keyword Momentum: Tính toán động lực từ khóa dựa trên tỷ lệ sản phẩm tăng hạng nhanh và động lực của top 10 sản phẩm hàng đầu.
Saturation Penalty & Price Fit: Tự động áp dụng phạt bão hòa (dựa trên lượt bán/đánh giá khủng) và tính điểm Price Fit phù hợp với affiliate.
AI Content Potential (Phase R6): Sử dụng các tiêu chí từ AI Review (điểm pain-point, viral, content-angle) để tính điểm nội dung động.
Kênh thông báo & Cảnh báo (Telegram Alerts):

Triển khai bộ điều khiển POST /alerts/telegram/rank-trends có cơ chế cooldown chống spam.
Tích hợp lệnh bot Telegram /trends và /rank để tra cứu nhanh.
Định dạng tin nhắn HTML hiển thị chi tiết điểm cơ hội, tóm tắt AI, góc quay video gợi ý và liên kết trực tiếp Shopee.
Xác minh & Kiểm thử (Verification):

Viết các bài test logic thuật toán toán học (rank-trend.helper.spec.ts).
Viết kiểm thử tích hợp E2E hoàn chỉnh (rank-trend.e2e-spec.ts và app.e2e-spec.ts) với mock AIService để tối ưu hóa thời gian chạy.
Biên dịch ứng dụng (npm run build) thành công 100%.