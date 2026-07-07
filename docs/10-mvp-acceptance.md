# MVP Acceptance Checklist

## Definition Of Done

MVP is done only when it can answer:

> Today, which products should I manually validate for MMO/Affiliate testing?

## Functional Checklist

- [ ] App starts locally with MongoDB and Redis.
- [ ] `/health` returns app, MongoDB, and Redis status.
- [ ] Raw records can be saved.
- [ ] Products can be normalized from raw records.
- [ ] Daily snapshots are created idempotently.
- [ ] Scoring can compare today vs 7 days ago.
- [ ] Opportunities include score, metrics, labels, and reasons.
- [ ] Telegram test alert works when token/chat id are configured.
- [ ] Daily top 10 alert can be generated from fixture data.
- [ ] System works with fixture data before live collector is used.

## Data Checklist

- [ ] `raw_records` stores source, query, collected_at, payload, payload_hash.
- [ ] `products` has unique source + platform_product_id.
- [ ] `product_snapshots` has unique product_id + date.
- [ ] `opportunities` has unique product_id + date.
- [ ] Indexes exist for date-based and score-based queries.

## Scoring Checklist

- [ ] High growth product scores high.
- [ ] Saturated bestseller is penalized.
- [ ] Low rating product is penalized.
- [ ] Tiny base growth is not over-rewarded.
- [ ] Reasons are understandable to a non-technical MMO user.
- [ ] Score is clamped from 0 to 10.

## Alert Checklist

Telegram message must include:

- [ ] Rank.
- [ ] Product name.
- [ ] Score.
- [ ] Sold growth 7d.
- [ ] Review growth 7d.
- [ ] Price.
- [ ] Rating.
- [ ] Top 2-3 reasons.
- [ ] Product URL.
- [ ] Warning label if risky.

Suggested message:

```txt
TOP 10 HOT PRODUCTS - 2026-07-05

1. May massage dau goi mini
Score: 8.4/10
Sold 7d: +96%
Review 7d: +65%
Price: 189,000 VND
Rating: 4.7
Labels: early_trend, content_friendly
Why:
- Review tang 65% trong 7 ngay
- Sold tang 96% trong 7 ngay
- Tong sold chua qua cao nen co the chua bao hoa
URL: https://example.com/product/1001
```

## Manual Validation Checklist

Before calling a product a "winner":

- [ ] Search TikTok manually for recent content.
- [ ] Search Facebook Ads Library manually for active ads.
- [ ] Check at least 5 competing listings.
- [ ] Read negative reviews.
- [ ] Estimate commission or margin.
- [ ] Check shipping and return risk.
- [ ] Write at least 3 content hooks.

## Stop Criteria

Stop expanding the system if, after 2-4 weeks:

- The tool does not find better products than manual search.
- Most top opportunities are irrelevant or impossible to promote.
- No products pass manual validation.
- Collection maintenance takes more time than product testing.

## Continue Criteria

Expand to TikTok/Meta only if:

- Shopee MVP reliably finds plausible opportunities.
- Telegram alerts are useful at least 3 days per week.
- At least 3 products pass manual validation.
- You have a repeatable content testing process.

