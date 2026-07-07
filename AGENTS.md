# Agent Operating Guide

You are building ProductPulse, a private MMO/Affiliate trend discovery tool.

Always read these files before coding:

1. `docs/00-product-vision.md`
2. `docs/01-system-architecture.md`
3. `docs/02-data-model.md`
4. `docs/03-scoring-algorithm.md`
5. `docs/04-agent-build-plan.md`
6. `docs/06-compliance-and-safety.md`
7. `docs/07-api-contract.md`
8. `docs/08-local-dev-docker.md`
9. `docs/09-test-fixtures.md`
10. `docs/10-mvp-acceptance.md`
11. `docs/11-rank-based-affiliate-trend-implementation.md`

Engineering rules:

- Build the smallest useful MVP first.
- Prefer NestJS, BullMQ, Redis, MongoDB, and Telegram bot integration.
- Keep platform collectors behind interfaces so Shopee, TikTok, Meta, Lazada, and Google Trends can be added independently.
- Store raw records separately from normalized product records.
- Every collector must support rate limiting, retry with backoff, and source attribution.
- Do not implement captcha bypass, account takeover, credential stuffing, or anti-bot evasion.
- Do not hard-code secrets. Use `.env`.
- Add tests for scoring functions and data normalization.
- Follow the API contracts in `docs/07-api-contract.md`.
- Use fixtures from `docs/09-test-fixtures.md` before live collection.

Primary success metric:

> Can the system find products with rising demand before they become obvious saturated bestsellers?

MVP is not complete until `docs/10-mvp-acceptance.md` passes.
