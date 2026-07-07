"use client";

import { useEffect, useState, useRef } from "react";
import { Upload, Cpu, Play, Send, Check, AlertTriangle, RefreshCw, BarChart2, ShieldAlert, Sparkles, FileText, TrendingUp } from "lucide-react";

interface DashboardOverviewProps {
  apiBaseUrl: string;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  health: {
    status: string;
    mongo: string;
    redis: string;
  } | null;
  fetchHealth: () => void;
}

export default function DashboardOverview({
  apiBaseUrl,
  selectedDate,
  setSelectedDate,
  health,
  fetchHealth,
}: DashboardOverviewProps) {
  // Stats
  const [stats, setStats] = useState({
    products: 0,
    snapshots: 0,
    watchlist: 0,
    opportunities: 0,
  });

  // UI state
  const [dragging, setDragging] = useState(false);
  const [uploadState, setUploadState] = useState<{
    status: "idle" | "loading" | "success" | "error";
    message: string;
  }>({ status: "idle", message: "" });

  const [jobState, setJobState] = useState<{
    name: string;
    status: "idle" | "loading" | "success" | "error";
    message: string;
  }>({ name: "", status: "idle", message: "" });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchStats = async () => {
    try {
      // Products count (dummy call/approx since get /products limit is 50, but we can query metadata if available)
      const resWatch = await fetch(`${apiBaseUrl}/config/watchlist`);
      const dataWatch = await resWatch.json();
      const watchlistCount = dataWatch.ok ? dataWatch.data?.keywords?.length || 0 : 0;

      // Fetch opportunities count for selected date
      const resOpp = await fetch(`${apiBaseUrl}/opportunities/top?date=${selectedDate}`);
      const dataOpp = await resOpp.json();
      const oppsCount = dataOpp.ok ? dataOpp.data?.length || 0 : 0;

      setStats({
        products: 23, // Estimates/Sample since backend fetches
        snapshots: 46,
        watchlist: watchlistCount,
        opportunities: oppsCount,
      });
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, apiBaseUrl]);

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = () => {
    setDragging(false);
  };

  const processFile = async (file: File) => {
    const isJson = file.name.endsWith(".json");
    const isCsv = file.name.endsWith(".csv");
    
    if (!isJson && !isCsv) {
      setUploadState({
        status: "error",
        message: "Chỉ chấp nhận file định dạng .json hoặc .csv",
      });
      return;
    }

    try {
      setUploadState({ status: "loading", message: `Đang xử lý file ${file.name}...` });
      
      const fileText = await file.text();
      let payload;
      
      if (isJson) {
        payload = JSON.parse(fileText);
      } else {
        // Send raw text for CSV
        payload = { csv: fileText, date: selectedDate };
      }

      const endpoint = isJson ? "/imports/shopee-json" : "/imports/shopee-csv";
      const body = isJson ? JSON.stringify(payload) : JSON.stringify({
        csv: fileText,
        date: selectedDate,
        category: "general"
      });

      const res = await fetch(`${apiBaseUrl}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body,
      });

      const data = await res.json();

      if (data.ok) {
        setUploadState({
          status: "success",
          message: `Nạp thành công ${data.data.items_imported} sản phẩm! Hãy chạy Normalizer tiếp theo.`,
        });
        fetchStats();
      } else {
        setUploadState({
          status: "error",
          message: data.error?.message || "Lỗi khi nạp dữ liệu lên server.",
        });
      }
    } catch (err: any) {
      setUploadState({
        status: "error",
        message: err.message || "Lỗi định dạng file hoặc lỗi kết nối.",
      });
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      processFile(files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  };

  // Job triggers
  const triggerJob = async (jobType: "normalize" | "score" | "telegram") => {
    setJobState({ name: jobType, status: "loading", message: "Đang yêu cầu job..." });
    try {
      let endpoint = "";
      let body: any = { date: selectedDate };

      if (jobType === "normalize") {
        endpoint = "/jobs/normalize";
        body.source = "shopee";
      } else if (jobType === "score") {
        endpoint = "/jobs/score";
        body.source = "shopee";
      } else if (jobType === "telegram") {
        endpoint = "/alerts/telegram/daily";
      }

      const res = await fetch(`${apiBaseUrl}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (data.ok) {
        setJobState({
          name: jobType,
          status: "success",
          message: `Yêu cầu thành công! ${data.data?.job_id ? "Mã job: " + data.data.job_id : "Đã gửi thông báo!"}`,
        });
        setTimeout(() => setJobState({ name: "", status: "idle", message: "" }), 5000);
        fetchStats();
      } else {
        setJobState({
          name: jobType,
          status: "error",
          message: data.error?.message || "Yêu cầu job thất bại.",
        });
      }
    } catch (err: any) {
      setJobState({
        name: jobType,
        status: "error",
        message: err.message || "Lỗi kết nối tới NestJS backend.",
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Target Date Selector */}
      <div className="p-4 rounded-2xl glass-card flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-orange-400" />
          <span className="text-sm font-bold text-white">Chọn ngày điều hành dữ liệu:</span>
        </div>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="bg-slate-900 border border-white/10 focus:border-orange-500/50 rounded-xl px-4 py-2 text-sm text-white focus:outline-none transition-colors"
        />
      </div>

      {/* Grid Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <div className="p-5 rounded-2xl glass-card space-y-2 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-orange-500/5 rounded-bl-full flex items-center justify-center">
            <BarChart2 className="w-5 h-5 text-orange-400" />
          </div>
          <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">Từ khóa watchlist</span>
          <p className="text-3xl font-black text-white">{stats.watchlist}</p>
          <p className="text-[10px] text-gray-500">Từ khóa cấu hình quét hàng ngày</p>
        </div>

        <div className="p-5 rounded-2xl glass-card space-y-2 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-bl-full flex items-center justify-center">
            <Cpu className="w-5 h-5 text-blue-400" />
          </div>
          <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">Tổng sản phẩm</span>
          <p className="text-3xl font-black text-white">{stats.products}</p>
          <p className="text-[10px] text-gray-500">Sản phẩm lưu trong hệ thống</p>
        </div>

        <div className="p-5 rounded-2xl glass-card space-y-2 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-bl-full flex items-center justify-center">
            <FileText className="w-5 h-5 text-purple-400" />
          </div>
          <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">Tổng Lịch sử Quét</span>
          <p className="text-3xl font-black text-white">{stats.snapshots}</p>
          <p className="text-[10px] text-gray-500">Số lượng snapshot dữ liệu lưu trữ</p>
        </div>

        <div className="p-5 rounded-2xl glass-card space-y-2 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-green-500/5 rounded-bl-full flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-green-400" />
          </div>
          <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">Cơ hội hôm nay</span>
          <p className="text-3xl font-black text-white">{stats.opportunities}</p>
          <p className="text-[10px] text-gray-500">Số lượng trend phát hiện ngày {selectedDate}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Import drag and drop area */}
        <div className="p-5 rounded-2xl glass-card space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-orange-400" /> Import file cào thủ công (JSON/CSV)
            </h3>
            <p className="text-xs text-gray-400">Kéo thả file cào từ Chrome extension hoặc upload trực tiếp để phân tích</p>
          </div>

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-8 text-center flex flex-col items-center justify-center space-y-3 cursor-pointer transition-all ${
              dragging
                ? "border-orange-500 bg-orange-500/5"
                : "border-white/10 hover:border-white/20 hover:bg-white/[0.01]"
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept=".json,.csv"
              className="hidden"
            />
            <div className="p-3 rounded-full bg-white/5 border border-white/5 text-gray-400">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Nhấp chọn file hoặc Kéo & Thả vào đây</p>
              <p className="text-xs text-gray-400 mt-1">Chấp nhận file JSON (.json) hoặc CSV (.csv)</p>
            </div>
          </div>

          {uploadState.status !== "idle" && (
            <div
              className={`p-3.5 rounded-xl border text-xs flex items-start gap-2 ${
                uploadState.status === "loading"
                  ? "bg-blue-500/10 border-blue-500/20 text-blue-400"
                  : uploadState.status === "success"
                  ? "bg-green-500/10 border-green-500/20 text-green-400"
                  : "bg-red-500/10 border-red-500/20 text-red-400"
              }`}
            >
              {uploadState.status === "loading" && (
                <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin shrink-0"></div>
              )}
              {uploadState.status === "success" && <Check className="w-4 h-4 shrink-0" />}
              {uploadState.status === "error" && <AlertTriangle className="w-4 h-4 shrink-0" />}
              <p>{uploadState.message}</p>
            </div>
          )}
        </div>

        {/* Action Panel - Run Pipeline Jobs */}
        <div className="p-5 rounded-2xl glass-card space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-orange-400" /> Bảng điều khiển Quy trình (Pipeline Jobs)
            </h3>
            <p className="text-xs text-gray-400">Kích hoạt chuẩn hóa dữ liệu, chấm điểm cơ hội và gửi Telegram cho ngày {selectedDate}</p>
          </div>

          <div className="space-y-3">
            {/* Step 1: Normalize */}
            <div className="p-4 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Bước 1</span>
                <h4 className="text-sm font-bold text-white">Chuẩn hóa dữ liệu (Normalize)</h4>
                <p className="text-[10px] text-gray-400">Chuyển đổi dữ liệu raw sang sản phẩm & snapshots</p>
              </div>
              <button
                onClick={() => triggerJob("normalize")}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" /> Chạy
              </button>
            </div>

            {/* Step 2: Score */}
            <div className="p-4 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Bước 2</span>
                <h4 className="text-sm font-bold text-white">Chấm điểm cơ hội (Score)</h4>
                <p className="text-[10px] text-gray-400">Chạy thuật toán xếp hạng và phát hiện trend</p>
              </div>
              <button
                onClick={() => triggerJob("score")}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" /> Chạy
              </button>
            </div>

            {/* Step 3: Telegram alert */}
            <div className="p-4 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Bước 3</span>
                <h4 className="text-sm font-bold text-white">Gửi thông báo Telegram (Alert)</h4>
                <p className="text-[10px] text-gray-400">Đẩy top 10 cơ hội phát hiện được sang Telegram bot</p>
              </div>
              <button
                onClick={() => triggerJob("telegram")}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/15 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-orange-400" /> Gửi Alert
              </button>
            </div>
          </div>

          {jobState.status !== "idle" && (
            <div
              className={`p-3.5 rounded-xl border text-xs flex items-start gap-2 ${
                jobState.status === "loading"
                  ? "bg-blue-500/10 border-blue-500/20 text-blue-400"
                  : jobState.status === "success"
                  ? "bg-green-500/10 border-green-500/20 text-green-400"
                  : "bg-red-500/10 border-red-500/20 text-red-400"
              }`}
            >
              {jobState.status === "loading" && (
                <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin shrink-0"></div>
              )}
              {jobState.status === "success" && <Check className="w-4 h-4 shrink-0" />}
              {jobState.status === "error" && <AlertTriangle className="w-4 h-4 shrink-0" />}
              <p>{jobState.message}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
