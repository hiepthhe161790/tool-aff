# System Architecture

## Tong Quan

```mermaid
flowchart TD
  Scheduler["Scheduler / Cron"] --> Queue["BullMQ Jobs"]
  Queue --> Shopee["Shopee Collector"]
  Queue --> TikTok["TikTok Collector - Phase 2"]
  Queue --> Meta["Meta Ads Collector - Phase 3"]
  Queue --> Trends["Google Trends Collector - Phase 4"]

  Shopee --> Raw["Raw Source Records"]
  TikTok --> Raw
  Meta --> Raw
  Trends --> Raw

  Raw --> Normalize["Normalizer"]
  Normalize --> Products["Products"]
  Normalize --> Snapshots["Daily Snapshots"]
  Products --> Scoring["Scoring Engine"]
  Snapshots --> Scoring
  Scoring --> Opportunities["Opportunities"]
  Opportunities --> Telegram["Telegram Alerts"]
  Opportunities --> Dashboard["Dashboard - Optional"]
```

## Stack De Xuat

- Backend: NestJS.
- Queue: BullMQ.
- Queue storage: Redis.
- Database: MongoDB.
- Alerts: Telegram Bot API.
- Optional dashboard: Next.js sau khi MVP co tin hieu dung.
- AI scoring: goi qua provider rieng sau khi da co du du lieu snapshot.

## Module Chinh

### Collector Module

Nhiem vu:

- Lay du lieu tu tung source.
- Luu raw response co source, timestamp, query, category.
- Khong ghi truc tiep vao bang product chuan hoa.

Interface de xuat:

```ts
export interface Collector<TQuery, TRaw> {
  source: DataSource;
  collect(query: TQuery): Promise<CollectedRecord<TRaw>[]>;
}
```

### Normalizer Module

Nhiem vu:

- Chuyen raw source ve schema chung.
- Match san pham trung nhau theo platform_product_id, shop_id, normalized_name.
- Tao hoac update product.
- Tao daily snapshot.

### Scoring Module

Nhiem vu:

- Tinh sold_growth_7d, review_growth_7d, velocity, demand_score, competition_score, affiliate_score, content_score.
- Xep hang opportunity.
- Giai thich ly do san pham duoc chon.

### Alert Module

Nhiem vu:

- Gui Telegram moi sang.
- Gui alert realtime neu score vuot nguong.
- Khong spam: moi product chi gui lai sau cooldown.

## Luong MVP Shopee

1. Scheduler tao job moi ngay luc 06:00.
2. Shopee collector lay product theo keyword/category whitelist.
3. Raw record duoc luu vao `raw_records`.
4. Normalizer update `products` va tao `product_snapshots`.
5. Scoring engine tinh opportunity.
6. Telegram gui top 10.

## Mo Rong Da Nen Tang

ProductPulse khong nen coi Shopee la nguon duy nhat.

Thu tu mo rong:

1. Shopee: xac nhan sales/review growth.
2. TikTok Creative Center: tim creative va product dang co traction.
3. Meta Ads Library: tim advertiser chay quang cao lau ngay.
4. Google Trends: xac nhan search demand.
5. Affiliate commission source: xac nhan kha nang co tien.

## Nguyen Tac Thiet Ke

- Crawl it hon nhung co snapshot deu.
- Uu tien delta/growth hon total volume.
- Tach raw data va normalized data.
- Moi score phai co explanation.
- Khong phu thuoc vao mot platform.
- Platform algorithm la hop den; tool chi suy luan qua tin hieu cong khai.

