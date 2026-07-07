"use client";

import { useEffect, useState } from "react";
import { Plus, Trash, Save, Power, Check, Info } from "lucide-react";

interface WatchlistManagerProps {
  apiBaseUrl: string;
}

interface WatchlistItem {
  keyword: string;
  category: string;
  enabled: boolean;
  limit_per_day?: number;
}

export default function WatchlistManager({ apiBaseUrl }: WatchlistManagerProps) {
  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [newKeyword, setNewKeyword] = useState("");
  const [newCategory, setNewCategory] = useState("general");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function fetchWatchlist() {
      try {
        setLoading(true);
        const res = await fetch(`${apiBaseUrl}/config/watchlist`);
        const data = await res.json();
        if (data.ok) {
          setItems(data.data?.keywords || []);
        } else {
          setError(data.error?.message || "Không thể lấy danh sách theo dõi.");
        }
      } catch (err: any) {
        setError(err.message || "Lỗi kết nối API.");
      } finally {
        setLoading(false);
      }
    }

    fetchWatchlist();
  }, [apiBaseUrl]);

  const handleToggle = (index: number) => {
    const updated = [...items];
    updated[index].enabled = !updated[index].enabled;
    setItems(updated);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyword.trim()) return;
    
    // Check duplication
    if (items.some(i => i.keyword.toLowerCase() === newKeyword.trim().toLowerCase())) {
      alert("Từ khóa này đã tồn tại trong danh sách!");
      return;
    }

    const newItem: WatchlistItem = {
      keyword: newKeyword.trim(),
      category: newCategory,
      enabled: true,
      limit_per_day: 100
    };

    setItems([...items, newItem]);
    setNewKeyword("");
  };

  const handleDelete = (index: number) => {
    const updated = items.filter((_, i) => i !== index);
    setItems(updated);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      setSuccess(false);

      const res = await fetch(`${apiBaseUrl}/config/watchlist`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ keywords: items })
      });
      const data = await res.json();
      
      if (data.ok) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      } else {
        setError(data.error?.message || "Không thể lưu cấu hình.");
      }
    } catch (err: any) {
      setError(err.message || "Lỗi kết nối API.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-white">Quản lý từ khóa (Watchlist)</h2>
          <p className="text-xs text-gray-400">Danh sách từ khóa sản phẩm được theo dõi và quét hàng ngày</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-500/50 text-white text-xs font-bold rounded-xl shadow-lg transition-all cursor-pointer"
        >
          {saving ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          ) : success ? (
            <Check className="w-4 h-4" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          {saving ? "Đang lưu..." : success ? "Đã lưu thành công!" : "Lưu cấu hình"}
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Add */}
        <div className="lg:col-span-1 p-5 rounded-2xl glass-card space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-orange-400" /> Thêm từ khóa mới
          </h3>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs text-gray-400 font-semibold">Từ khóa tìm kiếm</label>
              <input
                type="text"
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                placeholder="Ví dụ: máy massage đầu..."
                className="w-full bg-slate-900 border border-white/10 focus:border-orange-500/50 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none transition-colors"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-gray-400 font-semibold">Danh mục phân loại</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 focus:border-orange-500/50 rounded-xl px-4 py-2.5 text-sm text-gray-300 focus:outline-none transition-colors"
              >
                <option value="general">Chung (General)</option>
                <option value="health">Sức khỏe & Sắc đẹp</option>
                <option value="household">Đồ gia dụng</option>
                <option value="electronics">Điện tử & Phụ kiện</option>
                <option value="fashion">Thời trang</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-white/5 hover:bg-white/10 text-white text-xs font-bold rounded-xl border border-white/10 hover:border-white/20 transition-all cursor-pointer"
            >
              Thêm vào danh sách
            </button>
          </form>
          
          <div className="p-3.5 rounded-xl bg-orange-500/5 border border-orange-500/10 flex items-start gap-2 text-xs text-orange-400/90 leading-relaxed">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <p>
              Nhớ nhấn nút <strong>Lưu cấu hình</strong> ở góc phải phía trên sau khi thêm/sửa/xóa từ khóa để lưu vĩnh viễn vào hệ thống.
            </p>
          </div>
        </div>

        {/* Watchlist Table */}
        <div className="lg:col-span-2 p-5 rounded-2xl glass-card">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-3">
              <div className="w-6 h-6 border-2 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-xs text-gray-400">Đang lấy cấu hình từ khóa...</p>
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-16 text-gray-400 text-sm">
              Chưa có từ khóa nào được theo dõi. Hãy thêm từ khóa ở khung bên trái.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5 text-xs text-gray-400 font-bold uppercase tracking-wider">
                    <th className="pb-3 pl-2">Từ khóa</th>
                    <th className="pb-3">Danh mục</th>
                    <th className="pb-3 text-center">Trạng thái</th>
                    <th className="pb-3 text-right pr-2">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-sm">
                  {items.map((item, idx) => (
                    <tr key={idx} className="group hover:bg-white/[0.02]">
                      <td className="py-4 pl-2 font-bold text-white">{item.keyword}</td>
                      <td className="py-4">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/5 text-gray-300 border border-white/5 capitalize">
                          {item.category}
                        </span>
                      </td>
                      <td className="py-4 text-center">
                        <button
                          onClick={() => handleToggle(idx)}
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                            item.enabled
                              ? "bg-green-500/10 border-green-500/20 text-green-400 hover:bg-green-500/20"
                              : "bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20"
                          }`}
                        >
                          <Power className="w-3 h-3" />
                          {item.enabled ? "Bật" : "Tắt"}
                        </button>
                      </td>
                      <td className="py-4 text-right pr-2">
                        <button
                          onClick={() => handleDelete(idx)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-white/5 transition-colors cursor-pointer"
                        >
                          <Trash className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
