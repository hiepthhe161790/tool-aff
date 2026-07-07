"use client";

import { useEffect, useState } from "react";
import { Search, Calendar, Star, TrendingUp, HelpCircle, MessageSquare, ShoppingBag, Eye } from "lucide-react";

interface OpportunitiesListProps {
  apiBaseUrl: string;
  onViewDetails: (productId: string) => void;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
}

interface OpportunityItem {
  rank: number;
  product_id: string;
  name: string;
  score: number;
  trend_score: number;
  competition_score: number;
  metrics: {
    sold_growth_7d: number;
    review_growth_7d: number;
    rating: number;
    review_count: number;
    sold: number;
  };
  labels: string[];
  reasons: string[];
  url: string;
}

export default function OpportunitiesList({
  apiBaseUrl,
  onViewDetails,
  selectedDate,
  setSelectedDate,
}: OpportunitiesListProps) {
  const [opportunities, setOpportunities] = useState<OpportunityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [minScore, setMinScore] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState("all");

  useEffect(() => {
    async function fetchOpportunities() {
      if (!selectedDate) return;
      try {
        setLoading(true);
        setError(null);
        
        const params = new URLSearchParams({
          date: selectedDate,
          limit: "50",
        });

        const res = await fetch(`${apiBaseUrl}/opportunities/top?${params.toString()}`);
        const data = await res.json();
        
        if (data.ok) {
          setOpportunities(data.data || []);
        } else {
          setError(data.error?.message || "Không thể tải dữ liệu cơ hội.");
        }
      } catch (err: any) {
        setError(err.message || "Lỗi kết nối API backend.");
      } finally {
        setLoading(false);
      }
    }

    fetchOpportunities();
  }, [selectedDate, apiBaseUrl]);

  const formatPrice = (p: number) => {
    // If we don't have price inside opportunities array directly, we may need to look up or estimate.
    // Wait, the API contract says /opportunities/top returns product info. But wait, does it return price?
    // Let's verify: in scoring.service.ts, opportunities have product details but not directly price, or does it?
    // Let's check the backend product cache, or we can just format price when we display details.
    return "";
  };

  const filteredItems = opportunities.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesScore = item.score >= minScore;
    return matchesSearch && matchesScore;
  });

  const getLabelColor = (label: string) => {
    switch (label) {
      case "early_trend":
        return "bg-cyan-500/10 border-cyan-500/20 text-cyan-400";
      case "content_friendly":
        return "bg-purple-500/10 border-purple-500/20 text-purple-400";
      case "high_margin":
        return "bg-emerald-500/10 border-emerald-500/20 text-emerald-400";
      default:
        return "bg-white/5 border-white/10 text-gray-300";
    }
  };

  const getLabelText = (label: string) => {
    switch (label) {
      case "early_trend":
        return "Xu Hướng Sớm";
      case "content_friendly":
        return "Dễ Làm Content";
      case "high_margin":
        return "Hoa Hồng Cao";
      default:
        return label;
    }
  };

  return (
    <div className="space-y-6">
      {/* Filters Header */}
      <div className="p-5 rounded-2xl glass-card space-y-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
          Bộ lọc & Tìm kiếm cơ hội
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Target Date */}
          <div className="space-y-1">
            <label className="text-xs text-gray-400 font-semibold flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Ngày phân tích
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full bg-slate-900 border border-white/10 focus:border-orange-500/50 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none transition-colors"
            />
          </div>

          {/* Search text */}
          <div className="space-y-1 md:col-span-2">
            <label className="text-xs text-gray-400 font-semibold flex items-center gap-1">
              <Search className="w-3.5 h-3.5" /> Tìm kiếm tên sản phẩm
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Nhập tên sản phẩm để lọc nhanh..."
              className="w-full bg-slate-900 border border-white/10 focus:border-orange-500/50 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none transition-colors"
            />
          </div>

          {/* Score Threshold */}
          <div className="space-y-1">
            <label className="text-xs text-gray-400 font-semibold flex items-center justify-between">
              <span>Điểm cơ hội tối thiểu</span>
              <span className="font-bold text-orange-400">{minScore.toFixed(1)}/10</span>
            </label>
            <div className="pt-2">
              <input
                type="range"
                min="0"
                max="10"
                step="0.5"
                value={minScore}
                onChange={(e) => setMinScore(parseFloat(e.target.value))}
                className="w-full accent-orange-500 bg-slate-900 rounded-lg appearance-none h-1.5 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Grid List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 space-y-4">
          <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm text-gray-400">Đang phân tích và tải cơ hội mới nổi...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-24 rounded-2xl glass-card text-gray-400 text-sm">
          Không tìm thấy cơ hội nào phù hợp cho ngày {selectedDate}. Hãy đảm bảo bạn đã import và chạy job scoring cho ngày này.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredItems.map((item) => (
            <div key={item.product_id} className="p-5 rounded-2xl glass-card flex flex-col justify-between space-y-4 relative overflow-hidden group">
              {/* Score Badge */}
              <div className="absolute top-0 right-0 w-24 h-24 overflow-hidden pointer-events-none">
                <div className="absolute top-4 right-[-24px] rotate-45 bg-orange-500 text-white text-[10px] font-black py-1 px-8 shadow-md text-center w-[120px]">
                  SCORE: {item.score.toFixed(2)}
                </div>
              </div>

              {/* Main Content */}
              <div className="space-y-3 pr-12">
                {/* Rank & Labels */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-white/5 border border-white/10 text-xs font-black text-white flex items-center justify-center">
                    #{item.rank}
                  </span>
                  {item.labels.map((lbl) => (
                    <span
                      key={lbl}
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getLabelColor(
                        lbl
                      )}`}
                    >
                      {getLabelText(lbl)}
                    </span>
                  ))}
                </div>

                {/* Name */}
                <h4 className="text-base font-black text-white leading-snug line-clamp-2 group-hover:text-orange-400 transition-colors">
                  {item.name}
                </h4>

                {/* Stats indicators */}
                <div className="grid grid-cols-3 gap-2.5 pt-1.5">
                  <div className="p-2 rounded-xl bg-white/5 border border-white/5 space-y-0.5">
                    <span className="text-[10px] text-gray-400 flex items-center gap-1">
                      <TrendingUp className="w-3 h-3 text-emerald-400" /> Tốc độ bán
                    </span>
                    <p className="text-xs font-black text-white">
                      +{Math.round(item.metrics.sold_growth_7d * 100)}%
                    </p>
                  </div>
                  <div className="p-2 rounded-xl bg-white/5 border border-white/5 space-y-0.5">
                    <span className="text-[10px] text-gray-400 flex items-center gap-1">
                      <MessageSquare className="w-3 h-3 text-blue-400" /> Reviews
                    </span>
                    <p className="text-xs font-black text-white">
                      +{Math.round(item.metrics.review_growth_7d * 100)}%
                    </p>
                  </div>
                  <div className="p-2 rounded-xl bg-white/5 border border-white/5 space-y-0.5">
                    <span className="text-[10px] text-gray-400 flex items-center gap-1">
                      <Star className="w-3 h-3 text-yellow-400 fill-yellow-400/20" /> Đánh giá
                    </span>
                    <p className="text-xs font-black text-white">{item.metrics.rating} / 5</p>
                  </div>
                </div>

                {/* Reasons bullet points */}
                <div className="space-y-1.5 pt-2 border-t border-white/5">
                  {item.reasons.map((r, idx) => (
                    <div key={idx} className="flex items-start gap-1.5 text-xs text-gray-300">
                      <span className="text-orange-500 font-bold shrink-0">•</span>
                      <p>{r}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-3 border-t border-white/5">
                <button
                  onClick={() => onViewDetails(item.product_id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-white/5 hover:bg-white/10 text-white text-xs font-bold rounded-xl border border-white/5 hover:border-white/10 transition-all cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-orange-400" /> Lịch sử & Biểu đồ
                </button>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl transition-all shadow-md cursor-pointer"
                >
                  Xem Shopee
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
