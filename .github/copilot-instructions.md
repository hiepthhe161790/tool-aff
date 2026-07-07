# Copilot Instructions

Project: ProductPulse MMO Trend Hunter.

Before generating code, read:

- `README.md`
- `AGENTS.md`
- `docs/00-product-vision.md`
- `docs/01-system-architecture.md`
- `docs/02-data-model.md`
- `docs/03-scoring-algorithm.md`
- `docs/04-agent-build-plan.md`
- `docs/06-compliance-and-safety.md`
- `docs/07-api-contract.md`
- `docs/08-local-dev-docker.md`
- `docs/09-test-fixtures.md`
- `docs/10-mvp-acceptance.md`
- `docs/11-rank-based-affiliate-trend-implementation.md`

Build priority:

1. Small MVP first.
2. NestJS backend.
3. MongoDB persistence.
4. Redis + BullMQ jobs.
5. Shopee product snapshot collector behind an interface.
6. Scoring engine with tests.
7. Telegram alert.
8. Multi-source expansion only after MVP works.

Important constraints:

- Do not implement captcha bypass, stealth evasion, stolen cookie usage, or account-based scraping.
- Collect public/allowed data only.
- Store raw source records before normalization.
- Keep scoring functions pure and tested.
- Every opportunity score must include human-readable reasons.
- Design collectors so each platform adapter can be replaced without changing scoring logic.
- Use the fixture-first workflow before touching live collectors.
- Do not mark the MVP done until the acceptance checklist passes.
