# Data Model

## Enums

```ts
export enum DataSource {
  SHOPEE = "shopee",
  TIKTOK = "tiktok",
  META_ADS = "meta_ads",
  GOOGLE_TRENDS = "google_trends",
  MANUAL = "manual"
}
```

## raw_records

Luu du lieu goc de debug va re-normalize khi can.

```json
{
  "_id": "ObjectId",
  "source": "shopee",
  "source_record_id": "shopid_itemid_or_hash",
  "query": "may massage dau goi",
  "category": "health",
  "collected_at": "2026-07-04T06:00:00.000Z",
  "payload": {},
  "payload_hash": "sha256"
}
```

Indexes:

- `{ source: 1, source_record_id: 1, collected_at: -1 }`
- `{ collected_at: -1 }`
- `{ payload_hash: 1 }`

## products

Ban ghi san pham chuan hoa.

```json
{
  "_id": "ObjectId",
  "canonical_name": "May massage dau goi",
  "normalized_name": "may massage dau goi",
  "source": "shopee",
  "platform_product_id": "123_456",
  "platform_shop_id": "123",
  "shop_name": "Shop ABC",
  "shop_location": "Ha Noi",
  "category": "health",
  "url": "https://...",
  "image_url": "https://...",
  "price": 189000,
  "currency": "VND",
  "rating": 4.7,
  "review_count": 320,
  "sold": 900,
  "historical_sold": 5000,
  "created_at_source": "2026-06-20T00:00:00.000Z",
  "first_seen_at": "2026-07-01T06:00:00.000Z",
  "last_seen_at": "2026-07-04T06:00:00.000Z",
  "status": "active",
  "tags": ["health", "pain-point", "video-friendly"]
}
```

Indexes:

- `{ source: 1, platform_product_id: 1 }` unique.
- `{ normalized_name: 1 }`
- `{ category: 1, last_seen_at: -1 }`
- `{ review_count: -1 }`
- `{ sold: -1 }`

## product_snapshots

Snapshot moi ngay. Day la bang quan trong nhat de tinh growth.

```json
{
  "_id": "ObjectId",
  "product_id": "ObjectId",
  "source": "shopee",
  "date": "2026-07-04",
  "price": 189000,
  "rating": 4.7,
  "review_count": 320,
  "sold": 900,
  "historical_sold": 5000,
  "liked_count": 1200,
  "stock": 88,
  "raw_record_id": "ObjectId"
}
```

Indexes:

- `{ product_id: 1, date: 1 }` unique.
- `{ date: -1, source: 1 }`
- `{ review_count: -1 }`
- `{ sold: -1 }`

## opportunities

Ket qua scoring moi ngay.

```json
{
  "_id": "ObjectId",
  "product_id": "ObjectId",
  "date": "2026-07-04",
  "score": 8.4,
  "trend_score": 8.9,
  "demand_score": 8.2,
  "competition_score": 6.8,
  "affiliate_score": 7.5,
  "content_score": 8.7,
  "risk_score": 3.1,
  "metrics": {
    "sold_growth_7d": 0.8,
    "review_growth_7d": 0.42,
    "rating": 4.7,
    "review_count": 320,
    "sold": 900
  },
  "reasons": [
    "Review tang 42% trong 7 ngay",
    "Sold tang 80% trong 7 ngay",
    "Rating cao hon 4.5",
    "Tong sold chua qua cao nen co the chua bao hoa"
  ],
  "status": "new"
}
```

Indexes:

- `{ date: -1, score: -1 }`
- `{ product_id: 1, date: 1 }` unique.
- `{ status: 1, score: -1 }`

## ad_signals

Dung cho phase TikTok/Meta.

```json
{
  "_id": "ObjectId",
  "source": "meta_ads",
  "product_id": "ObjectId",
  "advertiser_name": "Brand ABC",
  "ad_id": "abc123",
  "ad_url": "https://...",
  "creative_text": "Giam dau goi sau 7 ngay...",
  "first_seen_at": "2026-06-01T00:00:00.000Z",
  "last_seen_at": "2026-07-04T00:00:00.000Z",
  "active_days": 33,
  "is_active": true,
  "landing_url": "https://...",
  "detected_product_name": "may massage dau goi"
}
```

## ai_reviews

Ket qua AI phan tich san pham.

```json
{
  "_id": "ObjectId",
  "product_id": "ObjectId",
  "date": "2026-07-04",
  "pain_point_score": 9,
  "viral_score": 8,
  "content_angle_score": 8,
  "saturation_risk": 5,
  "summary": "San pham giai quyet dau dau goi, de quay video before-after.",
  "content_angles": [
    "Nguoi lon tuoi dau goi khi leo cau thang",
    "Dan van phong/ngoi lau bi moi khop",
    "Qua tang cho bo me"
  ],
  "warnings": [
    "Can kiem tra claim y te de tranh noi qua cong dung"
  ]
}
```

