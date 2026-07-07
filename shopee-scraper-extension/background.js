/**
 * background.js — Service Worker cho ProductPulse Scraper Extension
 *
 * Chiến lược: Intercept network response của Shopee search API
 * thay vì parse DOM (DOM class thay đổi liên tục).
 *
 * Shopee frontend gọi internal API:
 *   https://shopee.vn/api/v4/search/search_items
 * Response là JSON đầy đủ bao gồm: itemid, shopid, name, price,
 * rating_star, sold, historical_sold, cmt_count, shop_name, etc.
 */

// Lưu trữ intercepted data tạm thời
let interceptedProducts = [];
let lastKeyword = '';
let lastDate = new Date().toISOString().slice(0, 10);

// Lắng nghe message từ content.js và popup.js
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'PRODUCTS_CAPTURED') {
    // Nhận data được intercept từ content.js
    const { products, keyword, date } = message;

    if (products && products.length > 0) {
      // Merge thêm vào danh sách đang có (tránh trùng lặp theo itemid)
      const existingIds = new Set(interceptedProducts.map(p => p.platform_product_id));
      const newProducts = products.filter(p => !existingIds.has(p.platform_product_id));
      interceptedProducts = [...interceptedProducts, ...newProducts];
      lastKeyword = keyword || lastKeyword;
      lastDate = date || lastDate;

      console.log(`[ProductPulse] Đã tích lũy ${interceptedProducts.length} sản phẩm`);
    }

    sendResponse({ ok: true, total: interceptedProducts.length });
    return true;
  }

  if (message.type === 'GET_PRODUCTS') {
    // Popup hỏi lấy dữ liệu hiện tại
    sendResponse({
      products: interceptedProducts,
      keyword: lastKeyword,
      date: lastDate,
      total: interceptedProducts.length,
    });
    return true;
  }

  if (message.type === 'CLEAR_PRODUCTS') {
    interceptedProducts = [];
    lastKeyword = '';
    sendResponse({ ok: true });
    return true;
  }

  if (message.type === 'EXPORT_JSON') {
    // Tạo file JSON chuẩn cho ProductPulse Dashboard
    const exportData = {
      date: lastDate,
      query: lastKeyword,
      category: message.category || 'general',
      items: interceptedProducts,
    };

    const jsonString = JSON.stringify(exportData, null, 2);
    const dataUrl = 'data:application/json;charset=utf-8,' + encodeURIComponent(jsonString);
    const filename = `shopee_${lastKeyword.replace(/\s+/g, '_')}_${lastDate}.json`;

    chrome.downloads.download({
      url: dataUrl,
      filename: filename,
      saveAs: false,
    }, (downloadId) => {
      sendResponse({ ok: true, filename, total: interceptedProducts.length, downloadId });
    });

    return true; // Keep async channel open
  }
});
