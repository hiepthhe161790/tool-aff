# ProductPulse — Lộ trình Phát triển Toàn diện

## Ngữ cảnh Hệ thống (Đọc trước khi code)

### Kiến trúc hiện tại
```
Shopee (JSON/CSV manual import)
        ↓
NestJS Backend (port 3000) — d:\sontayweb\toolShopee\productpulse-tmp\
  ├── /imports/shopee-json    (nạp file JSON thủ công)
  ├── /jobs/normalize         (chuyển raw → products + snapshots)
  ├── /jobs/score             (tính điểm cơ hội + AI review)
  ├── /opportunities/top      (trả top N sản phẩm theo ngày)
  ├── /config/watchlist       (GET/PUT danh sách từ khóa)
  └── /alerts/telegram/daily  (gửi Telegram)
        ↓
MongoDB (productpulse DB) + Redis (BullMQ queues)
        ↓
Next.js Dashboard (port 3005) — d:\sontayweb\toolShopee\productpulse-dashboard\
  ├── src/components/Sidebar.tsx
  ├── src/components/DashboardOverview.tsx   (upload file + trigger jobs)
  ├── src/components/OpportunitiesList.tsx  (bảng top cơ hội)
  ├── src/components/WatchlistManager.tsx   (quản lý từ khóa)
  └── src/components/ProductDetailModal.tsx (biểu đồ Recharts)
```

### Trạng thái hiện tại (2026-07-06)
| Hạng mục | Trạng thái | Ghi chú |
|---|---|---|
| NestJS Backend | ✅ Ổn định | Port 3000, hot-reload |
| MongoDB + Redis | ✅ Hoạt động | localhost:27017, :6380 |
| Import JSON/CSV thủ công | ✅ Hoạt động | POST /imports/shopee-json |
| Normalize → Score pipeline | ✅ Hoạt động | Giá tiền đúng, không NaN |
| Telegram Alerts | ✅ Hoạt động | Giá đúng, Top 10 real data |
| Dashboard Next.js | ✅ Port 3005 | 4 tabs, upload kéo thả |
| `/config/watchlist` API | ✅ Mới fix | GET + PUT hoạt động |
| Gemini AI Review | ⚠️ Fix model | Đã đổi sang gemini-2.0-flash, cần restart server |
| Shopee Live Collector | ❌ Blocked | 403 từ public API |

### Fix đã thực hiện (cần restart backend để có hiệu lực)
```env
# d:\sontayweb\toolShopee\productpulse-tmp\.env
GEMINI_MODEL=gemini-2.0-flash   # ← thêm dòng này (model 1.5-flash bị deprecated)
```
> **Restart backend**: Dừng terminal `npm run start:dev` → chạy lại để `.env` mới có hiệu lực.

---

## 🔴 Ưu tiên 1 — Unblock nguồn dữ liệu thực

### Phương án A: Chrome Extension (Nhanh nhất — 1-2 ngày)

**Mục tiêu**: Extension nhỏ manifest v3, mở trang Shopee search → bấm nút → xuất JSON chuẩn → kéo thả vào Dashboard.

**Vị trí code mới**: `d:\sontayweb\toolShopee\shopee-scraper-extension\`

```
shopee-scraper-extension/
  manifest.json          (manifest v3, host_permissions: shopee.vn)
  popup.html             (giao diện popup extension)
  popup.js               (UI logic + gọi content script)
  content.js             (chạy trong trang Shopee, trích xuất DOM)
  background.js          (service worker, optional)
  icons/                 (16/48/128px)
```

**Logic content.js** — Trích xuất từ DOM trang `shopee.vn/search?keyword=...`:
```js
// Selector cần trích xuất (có thể thay đổi nếu Shopee cập nhật DOM):
// - Tên: [data-sqe="name"] hoặc .shopee-search-item-result__item .name
// - Giá: .price-box__price hoặc [class*="price"]
// - Rating: .shopee-rating-stars__stars-active hoặc [class*="rating"]
// - Lượt bán: .shopee-item-card-new__sold hoặc text chứa "đã bán"
// - Link: <a href="/product/shopid/itemid">

// Output format (tương thích POST /imports/shopee-json):
{
  "date": "2026-07-06",
  "query": "<keyword từ URL>",
  "category": "general",
  "items": [
    {
      "name": "...",
      "price": 126854,        // số nguyên VND
      "rating": 4.8,
      "review_count": 120,
      "sold": 500,
      "historical_sold": 5000,
      "url": "https://shopee.vn/product/shopid/itemid",
      "platform_product_id": "itemid",
      "platform_shop_id": "shopid"
    }
  ]
}
```

**Bước thực hiện**:
1. Tạo thư mục `shopee-scraper-extension/`
2. Viết `manifest.json` với `content_scripts` match `https://shopee.vn/search*`
3. Viết `content.js` để parse DOM và tổng hợp danh sách sản phẩm
4. Viết `popup.html/js` với nút "Xuất JSON" → `chrome.downloads.download()` tạo file
5. Load extension vào Chrome: `chrome://extensions` → Developer mode → Load unpacked

**Lưu ý quan trọng**: Selector của Shopee có thể thay đổi. Cần verify lại trên trang thực tế trước khi code.

---

### Phương án B: Shopee Affiliate API (Ổn định — cần đăng ký)

**Điều kiện**: Có `SHOPEE_AFFILIATE_API_KEY` từ https://affiliate.shopee.vn/

**File cần cấu hình**:
```env
# d:\sontayweb\toolShopee\productpulse-tmp\.env
SHOPEE_AFFILIATE_API_KEY=your_key_here
```

**Flow tự động sau khi có key**:
- `ShopeeAffiliateAdapter` trong `src/collectors/shopee/shopee-affiliate.adapter.ts` đã được viết sẵn
- Cron jobs đã cấu hình: 6h00 collect → 6h30 normalize → 7h00 score + alert

---

## 🟠 Ưu tiên 2 — Gemini AI Review (Gần hoàn chỉnh)

**Trạng thái**: Model đã fix (`gemini-2.0-flash`), API key hợp lệ.

**Việc cần làm**:
1. Restart backend để nhận model mới từ `.env`
2. Chạy lại `/jobs/score` — lần này AI review sẽ được tạo trong collection `ai_reviews`
3. Nếu vẫn còn 429 (rate limit): Tăng delay giữa các lần gọi AI

**File liên quan**:
- `src/ai/ai.service.ts` — Service gọi Gemini API, đã có fallback an toàn
- `src/ai/schemas/ai-review.schema.ts` — Schema MongoDB cho ai_reviews
- `src/config/ai.config.ts` — Đọc `GEMINI_API_KEY` và `GEMINI_MODEL` từ env

**Nếu vẫn lỗi 429** — Thêm throttle delay vào `ai.service.ts`:
```typescript
// Thêm trước lệnh axios.post() trong generateEvaluationFromGemini():
await new Promise(resolve => setTimeout(resolve, 1500)); // delay 1.5s giữa các request
```

---

## 🟡 Ưu tiên 3 — Cải thiện Dashboard

### 3a. Live Job Status Polling

**File cần sửa**: `d:\sontayweb\toolShopee\productpulse-dashboard\src\components\DashboardOverview.tsx`

**Logic cần thêm** sau khi triggerJob():
```typescript
// Sau khi nhận job_id từ response, bắt đầu poll status mỗi 2 giây:
const pollJobStatus = async (jobId: string) => {
  const interval = setInterval(async () => {
    const res = await fetch(`${apiBaseUrl}/jobs/${jobId}`);
    const data = await res.json();
    if (data.data?.status === 'completed' || data.data?.status === 'failed') {
      clearInterval(interval);
      // Cập nhật UI hiển thị kết quả cuối
    }
    // Cập nhật progress bar với data.data?.progress
  }, 2000);
};
```

**Backend endpoint cần**: `GET /jobs/:id` — đã có trong `src/collectors/jobs/jobs.controller.ts`

---

### 3b. So sánh Rank Hôm qua vs Hôm nay

**File cần sửa**: `d:\sontayweb\toolShopee\productpulse-dashboard\src\components\OpportunitiesList.tsx`

**Logic**:
1. Fetch opportunities của cả `selectedDate` và ngày hôm trước (`selectedDate - 1 ngày`)
2. Build map `{ product_id → rank_yesterday }`
3. Khi render card, hiển thị `↑3` (xanh lá) hoặc `↓2` (đỏ) hoặc `NEW` (cam) so với hôm qua

```typescript
const rankDiff = yesterdayRankMap[item.product_id];
// Nếu không có trong hôm qua → hiển thị badge "NEW"
// Nếu rank giảm (số to hơn) → ↓ đỏ
// Nếu rank tăng (số nhỏ hơn) → ↑ xanh
```

---

### 3c. Thông tin AI Review trong Card

**File cần sửa**: `d:\sontayweb\toolShopee\productpulse-dashboard\src\components\OpportunitiesList.tsx`

**Backend cần**: Endpoint `/opportunities/top` cần trả thêm field `ai_review` trong data response.

**Sửa `src/opportunities/opportunities.controller.ts`** — Khi build response, populate thêm `ai_reviews` collection theo `product_id + date`.

**UI thêm vào Card**:
```tsx
{item.ai_review && (
  <div className="mt-3 pt-3 border-t border-white/5 space-y-1.5">
    <div className="flex gap-3 text-xs">
      <span>🎯 Pain: <strong>{item.ai_review.pain_point_score}/10</strong></span>
      <span>🔥 Viral: <strong>{item.ai_review.viral_score}/10</strong></span>
    </div>
    <p className="text-[11px] text-gray-400 italic">{item.ai_review.summary}</p>
    {item.ai_review.content_angles?.slice(0, 2).map((angle, i) => (
      <div key={i} className="text-[10px] text-purple-400">💡 {angle}</div>
    ))}
  </div>
)}
```

---

## 🟢 Ưu tiên 4 — Mở rộng nguồn dữ liệu

> ⚠️ **Chỉ bắt đầu khi MVP Shopee chứng minh hiệu quả** (theo `docs/10-mvp-acceptance.md`)

### Điều kiện tiên quyết
- Ít nhất 3 sản phẩm qua manual validation
- Telegram alerts hữu ích ≥ 3 ngày/tuần
- Shopee collector chạy ổn định ≥ 1 tuần

### TikTok Creative Center Collector
- **File mới**: `src/collectors/tiktok/tiktok-collector.service.ts` (stub đã có)
- **Nguồn**: TikTok Creative Center API (https://ads.tiktok.com/business/creativecenter/inspiration/topads)
- **Tín hiệu cần lấy**: Số lượng quảng cáo đang chạy theo từ khóa sản phẩm
- **Mapping vào scoring**: `adSignalScore` trong `src/scoring/scoring.helper.ts`

### Meta Ads Library Collector
- **File mới**: `src/collectors/meta-ads/meta-ads-collector.service.ts` (stub đã có)
- **Nguồn**: Meta Ad Library API (https://www.facebook.com/ads/library/api/)
- **Tín hiệu**: Số ngày quảng cáo active, số variants đang chạy
- **Cần**: `META_ADS_ACCESS_TOKEN` trong `.env`

### Google Trends Collector
- **File mới**: `src/collectors/google-trends/google-trends-collector.service.ts` (stub đã có)
- **Thư viện**: `google-trends-api` npm package
- **Tín hiệu**: Trend index 7 ngày, 30 ngày cho từ khóa sản phẩm

---

## 🔵 Ưu tiên 5 — Tính năng Dài hạn

### Telegram Bot Interactive Commands
**File cần sửa**: `src/alerts/telegram/telegram.service.ts`

Thêm webhook handler xử lý lệnh `/top`, `/search <keyword>`, `/product <id>`:
```typescript
// Thêm webhook endpoint: POST /alerts/telegram/webhook
// Shopee Bot đọc message từ update.message.text
// Nếu text === '/top' → gọi opportunities.getTop() → format → sendMessage
```

### Product Bookmarking
**File mới**: `src/bookmarks/` module
- Schema: `{ user_id, product_id, created_at, notes }`
- API: `POST /bookmarks`, `GET /bookmarks`, `DELETE /bookmarks/:id`
- Dashboard: Tab mới "Theo dõi riêng" trong Sidebar

### Multi-user / Auth Layer
**Stack**: NextAuth.js (Dashboard) + JWT Guard (Backend)
- Backend: `src/auth/` module với `POST /auth/login`, JWT strategy
- Dashboard: `next-auth` với credentials provider
- Chỉ cần khi muốn chia sẻ tool cho team hoặc bán gói

---

## 📋 Thứ tự Thực hiện Cụ thể (Session tiếp theo)

```
Session kế tiếp — bắt đầu từ đây:

[ ] BƯỚC 1: Restart backend (Ctrl+C + npm run start:dev)
            → Verify GEMINI_MODEL=gemini-2.0-flash có hiệu lực

[ ] BƯỚC 2: Chạy lại /jobs/score → kiểm tra log xem AI Review có chạy không
            → Nếu vẫn 404: kiểm tra ai.config.ts đọc đúng env chưa
            → Nếu 429: thêm delay 1.5s vào ai.service.ts

[ ] BƯỚC 3: Xây Chrome Extension (Phương án A)
            → Tạo d:\sontayweb\toolShopee\shopee-scraper-extension\
            → manifest.json + content.js + popup.html/js
            → Test trên trang shopee.vn/search?keyword=may+massage+dau+goi

[ ] BƯỚC 4: Live Job Polling trong Dashboard
            → Sửa DashboardOverview.tsx
            → Poll GET /jobs/:id mỗi 2 giây sau khi trigger

[ ] BƯỚC 5: AI Review trong Card Cơ hội
            → Sửa opportunities controller trả thêm ai_review
            → Sửa OpportunitiesList.tsx hiển thị Pain/Viral score
```

---

## 🔧 Lệnh Vận hành Hàng ngày

```bash
# Khởi động backend
cd d:\sontayweb\toolShopee\productpulse-tmp
npm run start:dev

# Khởi động dashboard
cd d:\sontayweb\toolShopee\productpulse-dashboard
npm run dev   # → http://localhost:3005

# Pipeline thủ công (nếu cần chạy nhanh)
curl -X POST http://localhost:3000/imports/shopee-json -H "Content-Type: application/json" -d @shopee_scraped.json
curl -X POST http://localhost:3000/jobs/normalize -H "Content-Type: application/json" -d '{"source":"shopee","date":"2026-07-06"}'
curl -X POST http://localhost:3000/jobs/score -H "Content-Type: application/json" -d '{"source":"shopee","date":"2026-07-06"}'
curl -X POST http://localhost:3000/alerts/telegram/daily -H "Content-Type: application/json" -d '{"date":"2026-07-06"}'
```
