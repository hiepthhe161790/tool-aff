Để hệ thống chạy thật (Live Collection & Automation) thay vì sử dụng dữ liệu ảo (fixture), bạn cần chuyển đổi nguồn dữ liệu từ dữ liệu tĩnh sang dữ liệu thực tế và thiết lập hệ thống tự động chạy theo lịch.

Dưới đây là 3 cách và các bước cấu hình cụ thể:

Cách 1: Sử dụng Shopee Affiliate API chính thức (Khuyên dùng & Tự động nhất)
Do Shopee chặn các công cụ cào dữ liệu (scraping) công cộng rất gắt gao, giải pháp tốt nhất, hợp pháp và ổn định nhất là sử dụng Shopee Affiliate API.

Đăng ký tài khoản Shopee Affiliate:
Truy cập: https://affiliate.shopee.vn/ và đăng ký tài khoản.
Yêu cầu cấp quyền Open API:
Vào mục Developer trong trang quản trị Affiliate và gửi yêu cầu cấp API Key.
Cấu hình vào .env:
Khi đã có API Key, mở file productpulse-tmp\.env lên và thêm dòng sau:
env
SHOPEE_AFFILIATE_API_KEY=your_shopee_affiliate_api_key_here
Khởi động lại ứng dụng:
Chạy lại server để hệ thống nhận API Key mới. Lúc này hệ thống sẽ chuyển từ chế độ cảnh báo/skip sang chế độ tự động gọi API Shopee thật để lấy danh sách sản phẩm và tỷ lệ hoa hồng thật.
Cách 2: Nhập dữ liệu thật thủ công từ file Excel / Google Sheets (CSV)
Nếu bạn có một công cụ quét Shopee khác bên ngoài hoặc tự tải danh sách sản phẩm từ các hội nhóm, bạn có thể tự import dữ liệu thật này vào hệ thống.

Chuẩn bị file CSV: Tạo một bảng dữ liệu (Excel hoặc Google Sheets) có các cột tiêu đề (hệ thống tự động phát hiện cột tiếng Anh và tiếng Việt):
name (Tên sản phẩm)
price (Giá sản phẩm)
sold (Đã bán)
rating (Đánh giá)
review_count (Số lượt đánh giá)
shop_name (Tên shop)
url (Link sản phẩm Shopee)
Import dữ liệu vào hệ thống:
Gửi request POST http://localhost:3000/imports/shopee-csv
Body (JSON) chứa nội dung CSV copy trực tiếp từ bảng tính:
json
{
  "date": "2026-07-05",
  "query": "may massage dau goi",
  "csv": "name,price,sold,rating,review_count,url\nMáy massage đầu gối Xiaomi,450000,120,4.8,45,https://shopee.vn/...\nMáy massage đầu gối hồng ngoại,620000,85,4.7,30,https://shopee.vn/..."
}
Chạy Normalize & Chấm điểm (Scoring) như quy trình ở phần trước.
Cách 3: Gọi lệnh cào dữ liệu thực tế (Live Collect) qua API
Khi bạn đã cấu hình xong Cách 1 (đã có SHOPEE_AFFILIATE_API_KEY), bạn có thể chủ động kích hoạt hệ thống cào dữ liệu trực tiếp bằng lệnh sau:

API: POST http://localhost:3000/jobs/collect/shopee
Body (JSON):
json
{
  "date": "2026-07-05",
  "keywords": ["may massage dau goi", "may hut bui mini"]
}
Hệ thống sẽ tạo một tác vụ ngầm (Queue Job) để kết nối Shopee Affiliate API kéo dữ liệu thật về lưu vào DB -> Normalize -> Scoring.
IV. Thiết lập tự động chạy hàng ngày (Cron Jobs Automation)
Để công cụ hoạt động như một trợ lý tự động (quét sản phẩm hot, chấm điểm và báo cáo về Telegram của bạn vào mỗi buổi sáng):

Đảm bảo các biến Cron Job trong file .env đã được mở:
env
# Giờ chạy (Ví dụ bên dưới sử dụng múi giờ Asia/Bangkok)
COLLECTOR_DAILY_CRON=0 6 * * *   # Thu thập dữ liệu vào lúc 6:00 sáng
SCORING_DAILY_CRON=30 6 * * *   # Chấm điểm tăng trưởng vào lúc 6:30 sáng
ALERT_DAILY_CRON=0 7 * * *      # Gửi báo cáo Telegram lúc 7:00 sáng
Cấu hình Telegram bot để nhận thông báo:
Tạo 1 bot Telegram thông qua @BotFather để lấy TELEGRAM_BOT_TOKEN.
Lấy CHAT_ID của bạn hoặc nhóm của bạn (bằng cách nhắn tin cho bot rồi truy cập https://api.telegram.org/bot<TOKEN>/getUpdates).
Điền vào file .env:
env
TELEGRAM_BOT_TOKEN=8735678688:AAFrjG6iEe6...
TELEGRAM_CHAT_ID=1943617789
Giữ cho ứng dụng của bạn luôn chạy trên máy tính hoặc VPS. Hàng ngày hệ thống sẽ tự động quét danh sách từ khóa trong Watchlist (được cấu hình trong src/collectors/watchlist/watchlist.service.ts), tính toán và gửi báo cáo sản phẩm hot trực tiếp về Telegram của bạn!