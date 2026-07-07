# Agent Prompts

Use these prompts with Copilot, Antigravity, Cursor, or another coding agent.

## Prompt 1 - Scaffold

```txt
Read README.md, AGENTS.md, and docs/00-product-vision.md through docs/06-compliance-and-safety.md.

Build Phase 0 from docs/04-agent-build-plan.md.

Use NestJS, TypeScript, MongoDB, Redis, BullMQ, and config validation.
Create a minimal health endpoint.
Do not implement collectors yet.
Keep code modular and production-readable.
```

## Prompt 2 - Data Models

```txt
Implement Phase 1 from docs/04-agent-build-plan.md.

Create schemas/models for raw_records, products, product_snapshots, and opportunities based on docs/02-data-model.md.
Add indexes exactly where useful.
Create TypeScript types/enums for DataSource and status fields.
Add tests for pure helpers and idempotency-related utility functions.
```

## Prompt 3 - Shopee Collector Adapter

```txt
Implement Phase 2 from docs/04-agent-build-plan.md.

Create a Collector interface and Shopee collector adapter.
The adapter must be isolated behind an interface so the data access method can be replaced later.
Add rate limiting, retry with backoff, source attribution, and raw_records persistence.
Do not implement captcha bypass, stealth evasion, or credential-based scraping.
If a source request fails, record the failure and continue other queries.
```

## Prompt 4 - Normalizer

```txt
Implement Phase 3 from docs/04-agent-build-plan.md.

Create a Shopee normalizer that converts raw_records into products and product_snapshots.
Upsert products by source + platform_product_id.
Create one snapshot per product per date.
Make the job idempotent.
Add tests using fixture raw payloads.
```

## Prompt 5 - Scoring Engine

```txt
Implement Phase 4 from docs/04-agent-build-plan.md.

Create pure scoring functions based on docs/03-scoring-algorithm.md.
Generate opportunity records from product snapshots.
Each opportunity must include score, sub-scores, metrics, labels, and human-readable reasons.
Add unit tests for high-growth, saturated, low-rating, and tiny-base cases.
```

## Prompt 6 - Telegram Alerts

```txt
Implement Phase 5 from docs/04-agent-build-plan.md.

Create Telegram alert service.
Add daily top 10 message and /top command if practical.
Message format must be concise:
rank, product name, score, growth, price, rating, reasons, URL.
Add cooldown to avoid repeating the same product too often.
```

## Prompt 7 - AI Evaluation

```txt
Implement Phase 6 from docs/04-agent-build-plan.md.

Create an AI service abstraction for product evaluation.
Input: product data, review snippets if available, trend/ad signals if available.
Output: validated JSON with pain_point_score, viral_score, content_angle_score, saturation_risk, summary, content_angles, warnings.
Do not let AI provider failure break the daily scoring job.
```

## Prompt 8 - Multi-source Expansion

```txt
Implement Phase 7 from docs/04-agent-build-plan.md.

Add one new source at a time.
Start with TikTok Creative Center signals, then Meta Ads Library, then Google Trends.
Every source must write raw_records first and normalize into separate signal collections or product records.
Scoring must tolerate missing sources.
```

