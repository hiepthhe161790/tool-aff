## Hướng dẫn Cài đặt & Sử dụng

### Bước 1 — Load Extension vào Chrome

1. Mở Chrome → gõ vào thanh địa chỉ: `chrome://extensions`
2. Bật **Developer mode** (góc phải trên)
3. Nhấn **Load unpacked** → chọn thư mục: `d:\sontayweb\toolShopee\shopee-scraper-extension`
4. Extension xuất hiện, icon **P** màu cam sẽ hiện trên thanh công cụ Chrome

> ⚠️ **Chú ý**: Cần thêm icon file nếu Chrome báo thiếu (xem bên dưới)

---

### Bước 2 — Thu thập dữ liệu

1. Mở trang Shopee: `https://shopee.vn/search?keyword=may+massage+dau+goi`
2. Đợi trang tải xong (~2-3 giây)
3. **Cuộn xuống** để tải thêm sản phẩm (lazy loading)
4. Bấm vào icon extension **P** ở thanh Chrome
5. Popup hiển thị số sản phẩm đã thu thập tự động (qua API intercept)
6. Nếu số = 0, bấm nút **"Thu thập từ DOM (Fallback)"**

---

### Bước 3 — Xuất & Import vào Dashboard

1. Chọn danh mục phù hợp trong popup (health, household, v.v.)
2. Bấm **"Tải xuống JSON"** → file `shopee_keyword_date.json` tự tải về thư mục Downloads
3. Mở Dashboard: `http://localhost:3005`
4. **Kéo thả file JSON** vào vùng Upload ở tab "Tổng quan điều hành"
5. Bấm **Chạy Normalize** → **Chạy Score** → xem kết quả ở tab "Cơ hội Mới nổi"

---

### Tạo icon tạm (nếu Chrome báo lỗi thiếu icon)

Chạy lệnh này trong PowerShell để tạo icon placeholder:
```powershell
# Tạo icon PNG đơn giản màu cam 16x16, 48x48, 128x128
# Hoặc copy bất kỳ file PNG nào vào thư mục icons/ với tên: icon16.png, icon48.png, icon128.png
```

Hoặc đơn giản hơn: bỏ trống phần `icons` trong manifest.json nếu Chrome cho phép.

---

### Phương án B — Shopee Affiliate API (khi có API key)

1. Đăng ký tại: https://affiliate.shopee.vn/
2. Vào mục **Developer** → yêu cầu cấp **API Key**
3. Khi nhận được key, mở file: `d:\sontayweb\toolShopee\productpulse-tmp\.env`
4. Thêm dòng: `SHOPEE_AFFILIATE_API_KEY=your_key_here`
5. Restart backend: `npm run start:dev`
6. Hệ thống sẽ **tự động** dùng Affiliate API thay vì manual import
7. Cron jobs sẽ chạy tự động: 6h00 collect → 6h30 normalize → 7h00 alert

---

### Cấu trúc file JSON xuất ra (tương thích 100% với backend)

```json
{
  "date": "2026-07-06",
  "query": "may massage dau goi",
  "category": "health",
  "items": [
    {
      "name": "Máy Massage Đầu 8 Đầu 4D",
      "price": 126854,
      "rating": 4.8,
      "review_count": 120,
      "sold": 500,
      "historical_sold": 5000,
      "shop_name": "Shop ABC",
      "shop_location": "Hà Nội",
      "url": "https://shopee.vn/...",
      "platform_product_id": "847291",
      "platform_shop_id": "283921"
    }
  ]
}
```
