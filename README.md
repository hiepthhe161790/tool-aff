# ProductPulse MMO Trend Hunter

Bo thiet ke he thong cho tool san san pham MMO/Affiliate dua tren tang truong thuc, khong phai chi dua vao bestseller.

Muc tieu cot loi:

> Tim san pham dang tang truong nhanh, co dau hieu dang duoc thi truong chap nhan, nhung chua qua dong nguoi chay.

## Tai lieu cho AI Agent

Doc theo thu tu nay neu dung Copilot, Antigravity, Cursor hoac AI coding agent:

1. [Product Vision](docs/00-product-vision.md)
2. [System Architecture](docs/01-system-architecture.md)
3. [Data Model](docs/02-data-model.md)
4. [Scoring Algorithm](docs/03-scoring-algorithm.md)
5. [Build Plan](docs/04-agent-build-plan.md)
6. [Agent Prompts](docs/05-agent-prompts.md)
7. [Compliance And Safety](docs/06-compliance-and-safety.md)
8. [API Contract](docs/07-api-contract.md)
9. [Local Dev Docker](docs/08-local-dev-docker.md)
10. [Test Fixtures](docs/09-test-fixtures.md)
11. [MVP Acceptance](docs/10-mvp-acceptance.md)
12. [Rank-Based Affiliate Trend Implementation](docs/11-rank-based-affiliate-trend-implementation.md)

## MVP Khuyen Lam Truoc

Khong xay dashboard lon ngay. MVP nen gom:

- Shopee collector cho 1-3 nganh hang.
- Snapshot hang ngay: sold, review_count, rating, price.
- MongoDB luu product va snapshot.
- Job tinh top tang truong 7 ngay.
- Telegram bot gui top 10 moi sang.

Tieu chi tiep tuc sau 2-4 tuan:

- Tool phat hien duoc san pham dang tang truong truoc khi ban thay no tran lan tren TikTok/Facebook.
- It nhat 3-5 san pham co the tao content affiliate thuc te.
- Ket qua tot hon cach tim thu cong.

Neu khong dat, dung mo rong crawler Shopee. Chuyen sang TikTok Creative Center, Facebook Ads Library hoac nguon commission.

## Lenh Nen Co Sau Khi Scaffold

```bash
npm run start:dev
npm run test
npm run test:e2e
npm run lint
npm run docker:up
npm run docker:down
```

## Nguyen Tac Lam Viec Voi AI Agent

Dung tung prompt trong [Agent Prompts](docs/05-agent-prompts.md), khong yeu cau AI code ca he thong mot lan.

Thu tu tot nhat:

1. Scaffold.
2. Data model.
3. Fixture va scoring tests.
4. Shopee collector adapter.
5. Normalizer.
6. Telegram alert.
7. Moi tinh den dashboard hoac multi-source.
