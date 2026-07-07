"use client";

import { useEffect, useState } from "react";
import { X, Calendar, Star, ShoppingBag, MessageSquare, ExternalLink, TrendingUp } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

interface ProductDetailModalProps {
  productId: string;
  onClose: () => void;
  apiBaseUrl: string;
}

interface SnapshotData {
  date: string;
  price: number;
  rating: number;
  review_count: number;
  sold: number;
  historical_sold: number;
}

interface ProductDetails {
  id: string;
  canonical_name: string;
  source: string;
  platform_product_id: string;
  shop_name: string;
  price: number;
  rating: number;
  review_count: number;
  sold: number;
  url: string;
}

export default function ProductDetailModal({
  productId,
  onClose,
  apiBaseUrl,
}: ProductDetailModalProps) {
  const [product, setProduct] = useState<ProductDetails | null>(null);
  const [snapshots, setSnapshots] = useState<SnapshotData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    async function fetchDetails() {
      try {
        setLoading(true);
        // Fetch product details
        const resProd = await fetch(`${apiBaseUrl}/products/${productId}`);
        const dataProd = await resProd.json();
        
        if (dataProd.ok && dataProd.data) {
          setProduct(dataProd.data.product);
          // Fetch snapshots
          const resSnap = await fetch(`${apiBaseUrl}/products/${productId}/snapshots`);
          const dataSnap = await resSnap.json();
          if (dataSnap.ok && dataSnap.data) {
            // Sort snapshots by date ascending
            const sortedSnapshots = [...dataSnap.data].sort(
              (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
            );
            setSnapshots(sortedSnapshots);
          }
        } else {
          setError(dataProd.error?.message || "Không thể lấy thông tin sản phẩm.");
        }
      } catch (err: any) {
        setError(err.message || "Lỗi kết nối API.");
      } finally {
        setLoading(false);
      }
    }

    if (productId) {
      fetchDetails();
    }
  }, [productId, apiBaseUrl]);

  const formatPrice = (p: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(p);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl glass border border-white/10 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-orange-500/10 text-orange-400">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">Lịch sử tăng trưởng</h3>
              <p className="text-xs text-gray-400">Mã sản phẩm: {product?.platform_product_id || productId}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center p-12 space-y-4">
            <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm text-gray-400">Đang tải dữ liệu lịch sử sản phẩm...</p>
          </div>
        ) : error ? (
          <div className="p-12 text-center text-red-400">
            <p>{error}</p>
          </div>
        ) : !product ? (
          <div className="p-12 text-center text-gray-400">
            <p>Không tìm thấy thông tin sản phẩm.</p>
          </div>
        ) : (
          <div className="p-6 space-y-6 flex-1">
            {/* Meta Info */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-1">
                <span className="text-xs text-gray-400 flex items-center gap-1">
                  <ShoppingBag className="w-3.5 h-3.5" /> Tên sản phẩm
                </span>
                <p className="text-sm font-bold text-white line-clamp-2">{product.canonical_name}</p>
              </div>
              <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-1">
                <span className="text-xs text-gray-400">Giá bán hiện tại</span>
                <p className="text-lg font-black text-orange-400">{formatPrice(product.price)}</p>
              </div>
              <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-1">
                <span className="text-xs text-gray-400 flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-yellow-400/20 text-yellow-400" /> Đánh giá
                </span>
                <p className="text-lg font-black text-white">{product.rating} / 5</p>
              </div>
              <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-1">
                <span className="text-xs text-gray-400 flex items-center gap-1">
                  <MessageSquare className="w-3.5 h-3.5" /> Lượt bán / Nhận xét
                </span>
                <p className="text-lg font-black text-white">
                  {product.sold} <span className="text-xs text-gray-400 font-normal">bán</span> | {product.review_count} <span className="text-xs text-gray-400 font-normal">review</span>
                </p>
              </div>
            </div>

            {/* Charts section */}
            {mounted && snapshots.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Chart 1: Sold */}
                <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-3">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Biểu đồ Lượt bán (Tích lũy)</h4>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={snapshots}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey="date" stroke="#9ca3af" fontSize={11} />
                        <YAxis stroke="#9ca3af" fontSize={11} />
                        <Tooltip
                          contentStyle={{ backgroundColor: "#1f2937", borderColor: "rgba(255,255,255,0.1)", borderRadius: "8px" }}
                          labelStyle={{ color: "#ffffff", fontWeight: "bold" }}
                        />
                        <Line
                          type="monotone"
                          dataKey="historical_sold"
                          name="Tổng Lượt Bán"
                          stroke="#f97316"
                          strokeWidth={2}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart 2: Reviews */}
                <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-3">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Biểu đồ Nhận xét (Reviews)</h4>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={snapshots}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey="date" stroke="#9ca3af" fontSize={11} />
                        <YAxis stroke="#9ca3af" fontSize={11} />
                        <Tooltip
                          contentStyle={{ backgroundColor: "#1f2937", borderColor: "rgba(255,255,255,0.1)", borderRadius: "8px" }}
                          labelStyle={{ color: "#ffffff", fontWeight: "bold" }}
                        />
                        <Line
                          type="monotone"
                          dataKey="review_count"
                          name="Tổng Nhận Xét"
                          stroke="#3b82f6"
                          strokeWidth={2}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center rounded-xl bg-white/5 border border-white/5">
                <p className="text-sm text-gray-400">Không đủ dữ liệu lịch sử để vẽ biểu đồ.</p>
              </div>
            )}

            {/* Bottom Actions */}
            <div className="flex justify-between items-center pt-4 border-t border-white/5">
              <span className="text-xs text-gray-400">Cửa hàng: <strong className="text-white">{product.shop_name}</strong></span>
              <a
                href={product.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-colors cursor-pointer"
              >
                Xem trên Shopee <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
