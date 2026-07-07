"use client";

import { BarChart2, TrendingUp, Settings, Activity, BookOpen } from "lucide-react";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  health: {
    status: string;
    mongo: string;
    redis: string;
  } | null;
  healthError: boolean;
}

export default function Sidebar({
  activeTab,
  setActiveTab,
  health,
  healthError,
}: SidebarProps) {
  const menuItems = [
    { id: "overview", label: "Tổng quan điều hành", icon: BarChart2 },
    { id: "opportunities", label: "Cơ hội Mới nổi", icon: TrendingUp },
    { id: "watchlist", label: "Từ khóa Watchlist", icon: Settings },
    { id: "help", label: "Hướng dẫn Sử dụng", icon: BookOpen },
  ];

  return (
    <aside className="w-64 glass border-r border-white/5 flex flex-col justify-between p-6 h-screen sticky top-0">
      <div className="space-y-8">
        {/* Logo brand */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-orange-500 flex items-center justify-center text-white font-black text-lg shadow-lg shadow-orange-500/20">
            P
          </div>
          <div>
            <h1 className="text-sm font-black text-white tracking-wider uppercase">ProductPulse</h1>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Affiliate Tool</p>
          </div>
        </div>

        {/* Menu Navigation */}
        <nav className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? "bg-orange-500 text-white shadow-lg shadow-orange-500/20"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Backend health status badge */}
      <div className="p-3.5 rounded-xl bg-white/5 border border-white/5 space-y-2">
        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5" /> API Backend Status
        </span>
        <div className="flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full ${
              healthError
                ? "bg-red-500 animate-pulse"
                : health?.status === "ok"
                ? "bg-green-500"
                : "bg-yellow-500 animate-pulse"
            }`}
          />
          <span className="text-xs font-semibold text-white">
            {healthError
              ? "Không kết nối được API"
              : health?.status === "ok"
              ? "API Đang Chạy"
              : "Đang tải trạng thái..."}
          </span>
        </div>
        {health?.status === "ok" && (
          <div className="grid grid-cols-2 gap-1 text-[9px] text-gray-400 pt-1 border-t border-white/5">
            <div>DB: <span className="text-green-400 font-bold">{health.mongo}</span></div>
            <div>Queue: <span className="text-green-400 font-bold">{health.redis}</span></div>
          </div>
        )}
      </div>
    </aside>
  );
}
